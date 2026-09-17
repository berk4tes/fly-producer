# Local Ableton set

The verified Windows computer has `EXP-001 Project/EXP-001.als`, created in Live 12.4.3 Suite with Operator and a fixed 16-note test phrase. Live sets are excluded from git; back up the folder separately.

To rebuild on Windows or macOS: open a new Live set, add Operator to the first MIDI track, leave the first Session clip slot empty, install/select AbletonOSC, run `npm run setup:operator`, then connect the panel and test all three mappings. Click Create reference phrase or Generate in Live and save the set with Live's Save Live Set As command. The `.als` file is cross-platform, but this repository intentionally keeps Live projects and recordings outside Git.
