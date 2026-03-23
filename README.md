# Retakeout

Google Photos Takeout is pretty good—but not great. It is unreliable when it comes to EXIF data—preferring to store that data in a `.json` file instead—and has very poor handling of long filenames (we're talking 40 + extension—which is common).

## How This Tool Helps

This tool works by:

1. Extracting your `takeout-*.zip` files.
2. Scanning all `.json` files in the extracted folder.
3. Matching each `.json` file to both its original media file, and its edited media file, if one exists.
    - This is the most challenging and most brittle part of the process, as there are multiple reasons it may be difficult. (See **How Google Takeout Exports Photos**.)
4. Renaming the media files to their original, non-truncated format.
5. Applying the EXIF data to the media files.

## How Google Takeout Exports Photos

Google Takeout's filename truncation reduces a filename's length (not including extension) to 51 characters minus the length of the extension (e.g., for ".jpg", the max length is `51 - 4 = 47`). Once truncated, if there are filename conflicts, a disambiguation number (e.g., "(1)") is added. However, this process is done separately for photo and metadata files, meaning that a (1) on a photo and a (1) on a metadata file may refer to different images.

To confound this further:

1. Files which have been edited will have an `-edited` suffix attached; however, this may be truncated as well (e.g., `-edi` or even just `-`).
2. Metadata files only track the name of the file *at upload time*, but not the truncated name of either the downloaded original or edited file.

Because of how Google Photos handles exporting file names, there are a lot of edge cases that come up as soon as pre-upload media file base names get longer than 40 characters (since adding `-edited.jpeg` would put it at the 51 max).

Some of these cases are handled in `src/googlePhotos/__tests__` which are run as end-to-end test scenarios. However, these aren't perfect and with the vast variety of file names out there, new edge cases come up all the time.

### Unsolvable Problems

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
