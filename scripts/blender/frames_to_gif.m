// Assemble Blender preview PNGs into an animated GIF using macOS ImageIO.
// Usage: frames_to_gif <frames-directory> <output.gif> [fps]

#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
#import <math.h>

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        if (argc < 3) {
            fprintf(stderr, "frames directory and output path required\n");
            return 2;
        }
        NSString *directory = [NSString stringWithUTF8String:argv[1]];
        NSURL *output = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[2]]];
        double fps = argc > 3 ? MAX(1.0, atof(argv[3])) : 30.0;
        NSError *error = nil;
        NSArray<NSString *> *entries = [[NSFileManager defaultManager]
            contentsOfDirectoryAtPath:directory error:&error];
        if (error) {
            fprintf(stderr, "%s\n", error.localizedDescription.UTF8String);
            return 3;
        }
        NSPredicate *imageOnly = [NSPredicate predicateWithBlock:^BOOL(NSString *name, NSDictionary *_) {
            NSString *extension = name.pathExtension.lowercaseString;
            return [extension isEqualToString:@"png"] || [extension isEqualToString:@"jpg"] || [extension isEqualToString:@"jpeg"];
        }];
        NSArray<NSString *> *files = [[entries filteredArrayUsingPredicate:imageOnly]
            sortedArrayUsingSelector:@selector(localizedStandardCompare:)];
        if (files.count == 0) {
            fprintf(stderr, "no PNG or JPEG frames found\n");
            return 4;
        }

        CGImageDestinationRef destination = CGImageDestinationCreateWithURL(
            (__bridge CFURLRef)output, CFSTR("com.compuserve.gif"), files.count, NULL);
        if (!destination) {
            fprintf(stderr, "could not create GIF destination\n");
            return 5;
        }
        NSDictionary *global = @{
            (__bridge NSString *)kCGImagePropertyGIFDictionary: @{
                (__bridge NSString *)kCGImagePropertyGIFLoopCount: @0
            }
        };
        CGImageDestinationSetProperties(destination, (__bridge CFDictionaryRef)global);
        NSUInteger frameIndex = 0;
        for (NSString *name in files) {
            // GIF delays are stored in centiseconds. Rounding every frame to the
            // same value makes 15 fps become 14.29 fps. Round cumulative time
            // instead, alternating 6/7 cs delays while preserving total length.
            double start = round((double)frameIndex * 100.0 / fps) / 100.0;
            double end = round((double)(frameIndex + 1) * 100.0 / fps) / 100.0;
            double delay = MAX(0.01, end - start);
            NSDictionary *frameProperties = @{
                (__bridge NSString *)kCGImagePropertyGIFDictionary: @{
                    (__bridge NSString *)kCGImagePropertyGIFDelayTime: @(delay),
                    (__bridge NSString *)kCGImagePropertyGIFUnclampedDelayTime: @(delay)
                }
            };
            NSURL *url = [NSURL fileURLWithPath:[directory stringByAppendingPathComponent:name]];
            CGImageSourceRef source = CGImageSourceCreateWithURL((__bridge CFURLRef)url, NULL);
            CGImageRef image = source ? CGImageSourceCreateImageAtIndex(source, 0, NULL) : NULL;
            if (!image) {
                fprintf(stderr, "could not read %s\n", url.path.UTF8String);
                if (source) CFRelease(source);
                CFRelease(destination);
                return 6;
            }
            CGImageDestinationAddImage(destination, image, (__bridge CFDictionaryRef)frameProperties);
            CGImageRelease(image);
            CFRelease(source);
            frameIndex++;
        }
        BOOL ok = CGImageDestinationFinalize(destination);
        CFRelease(destination);
        if (!ok) {
            fprintf(stderr, "could not finalize GIF\n");
            return 7;
        }
        printf("ANIMATION_GIF=%s\n", output.path.UTF8String);
        return 0;
    }
}
