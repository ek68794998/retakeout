# Retakeout

Google Photos Takeout is pretty good—but not great. It is unreliable when it comes to EXIF data—preferring to store that data in a `.json` file instead—and has very poor handling of long filenames (we're talking 40 + extension—which is common).

**Retakeout** exists to close the gap between what Google Takeout does and what an owner of its exported photos and videos is typically seeking.

## Running the Project

1. Clone the repository locally.
2. Run `npm install` in the root directory.
3. Run `npm start` in the root directory.

## Developing and Contributing

This project is not actively maintained due to time constraints, and therefore is not open for contributions. However, you are welcome to fork the repository and work on it yourself. The requirements are pretty minimal, common commands (such as running the test suites) have entries in `package.json`, and the repository has been set up with some barebones Claude Code integration as well.

Code coverage hovers around 47%–53%, with most of the tests being on the wacky file naming logic that Google Takeout uses.

## Overview

### How This Tool Helps

There are two different workflows that this tool supports. The tool starts by:

1. Asking you which workflow you'd like to choose:
    a. "I have the Takeout ZIP files AND the original photos and videos backed up"; or
    b. "I only have the Takeout ZIP files"
2. Extracting your `takeout-*.zip` files.

The reason we divide into two workflows is simple: as described in the sections below, Google Takeout's metadata `.json` files contain references to the **original, pre-upload file name** of your media files—but if the file name is too long, it will be truncated in the download, resulting in a mismatch between what's in the metadata file and what the media file's actual name is. So, if you have backups of the originals that *aren't* truncated, the tool can instead match *those* files to the Takeout metadata files.

### Workflow A: Takeout ZIP Files & Original backups

Once the files have been extracted, this workflow executes by:

1. Indexing all media files in your original backup folder.
2. Scanning all `.json` files in the extracted folder.
3. Matching each `.json` file to the original backup file **by file name only**.
    - The caveat here is that any edits made in Google Photos are lost.
    - Also, if the `.json` file points to a file in the Takeout data those name is **not** truncated, it will use that file instead of looking in the originals.
4. Checking for duplicate file names.
    - If any are found, check the image contents: if they are the same, ignore the duplicate; otherwise, ask the user how to proceed: use the first duplicate, or abort.
    - This ensures that the script can deterministically map each metadata file to exactly one media file.
5. Deleting all media files in the Takeout folder which are not matched to a metadata file in step 3.
6. Copying all the original files, which were deterministically mapped to a metadata file, to the Takeout folder containing that metadata file.
7. Applying the EXIF data to the media files.
8. Renaming all media folders in the `/Takeout/Google Photos` directory based on the `metadata.json` file containing the album name.

### Workflow B: Takeout ZIP Files Only

Once the files have been extracted, this workflow executes by:

1. Scanning all `.json` files in the extracted folder.
2. Matching each `.json` file to both its original media file, and its edited media file, if one exists.
    - This is the most challenging and most brittle part of the process, as there are multiple reasons it may be difficult. (See **How Google Takeout Exports Photos**.)
3. Renaming the media files to their original, non-truncated format.
4. Applying the EXIF data to the media files.
5. Renaming all media folders in the `/Takeout/Google Photos` directory based on the `metadata.json` file containing the album name.

### How Google Takeout Exports Photos

#### The Ideal Scenario

Google Takeout will produce one or more ZIP files (usually capped at about 2.15 GB) which can all be extracted to the same directory (they will merge, not overwrite each other). Within the extracted folder, there will be a `Takeout` folder, and within that, a folder titled `Google Photos`. Here, your media will be sorted **both** by year (e.g., "Photos from 2020") and album (e.g., "John's First Birthday"), assuming you simply used "Select all" when performing the data export. This means that anything in an album will also be duplicated in a "Photos from ######" folder (unless you chose not to export those when configuring the export).

Within each folder, there will be all downloaded media files with their original names; if the file has been edited in the Google Photos UI, there will also be a version with `-edited` on the end of it. Each original media file will also have a corresponding metadata file containing information about the media. Finally, if the folder is an album, it will have a `metadata.json` file which has some data about the album (primarily, the `title` field).

For example:

```
/Users/jsmith/Takeout/Google Photos
└── My Album
    ├── IMG_1234.jpg
    ├── IMG_1234-edited.jpg
    ├── IMG_1234.jpg.supplemental-metadata.json
    └── metadata.json
```

There is sometimes, but not always, EXIF data preserved on these downloaded media files. Generally speaking, any EXIF data not preserved is instead stored in the `*.supplemental-metadata.json` file.

Were all albums in this format with clean file names, linking the metadata to both the original and edited media files would be incredibly simple. Unfortunately, it is rare for albums to end up with an output this clean because of how Google Takeout both truncates and de-dupes file names.

#### The Unfortunate Reality

Google Takeout performs truncation and de-duplication of everything in the exported folder.

First, all album folders will have their names truncated to 50 characters. If there are duplicates after this, they are merged. For example, having the albums:

- My Album With a Very Long Title With More Than Fifty Characters 1
- My Album With a Very Long Title With More Than Fifty Characters 2
- My Album With a Very Long Title With More Than Fifty Characters 3

Will result in them all being merged into one folder called "My Album With a Very Long Title With More Than Fif".

Second, truncation and de-duplication are performed on the files themselves. This process reduces a filename's length (not including extension) to 51 characters minus the length of the extension (e.g., for ".jpg", the max length is `51 - 4 = 47`). Once truncated, if there are filename conflicts, a disambiguation number (e.g., "(1)") is added. However, this process is done separately for photo and metadata files, meaning that a (1) on a photo and a (1) on a metadata file may not refer to each other.

To confound this further:

1. Files which have been edited will have an `-edited` suffix attached; however, this may be truncated as well (e.g., `-edi` or even just `-`) or entirely missing if the root name is longer than the maximum permitted.
2. Metadata files track the name of the file *at upload time* in the `title` field; however, this may not be the same as the truncated name of either the downloaded original or edited file.

Because of how Google Photos handles exporting file names, there are a lot of edge cases that come up as soon as pre-upload media file base names get longer than 40 characters (since adding `-edited.jpeg` would put it at the 51 max).

Some of these cases are handled in `src/googlePhotos/__tests__` which are run as end-to-end test scenarios. However, these aren't perfect and with the vast variety of file names out there, new edge cases come up all the time.

#### Unsolvable Problems

Unfortunately, because this truncation is lossy, there are certain cases we cannot resolve. Below is one example of such a scenario, in which a missing JSON file means that it is impossible to cleanly map the remaining JSON files to their corresponding image or video files.

To illustrate, imagine the max file length is 9 instead of 51; for `.jpg` files, this limits the pre-extension part of the path to 5 characters, *plus* the disambiguation number.

Let's say we have 3 image files, with the following original names:

- `VacationAustralia.jpg`
- `VacationBrussels.jpg`
- `VacationVietnam.jpg`

When exported by Google Photos Takeout, they will be truncated to:

- `Vacat.jpg`
- `Vacat(1).jpg`
- `Vacat(2).jpg`

However, let's now assume that one of the three is missing a metadata (`.json`) file. This leaves us with the following truncated metadata files: `Vaca.json`, `Vaca(1).json`

The `/title` field inside these JSON files will correctly have the *original* filename of the corresponding media file—so, in our example, that might be `VacationAustralia.jpg` and `VacationVietnam.jpg`. The problem is that we do not know which of the truncated image file names these map to since there's no way to know, without any information about `VacationBrussels.jpg`, whether `VacationVietnam.jpg` is `Vacat(1).jpg` or `Vacat(2).jpg`.

This project handles this case by greedily taking metadata files and associating them with photos (two photos, if they are an unedited-edited pair). If we have media files remaining once all metadata files have been read, then we log a warning for the user to check it out manually.
