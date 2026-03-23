/* Google Takeout uses non-breaking spaces between time and meridian. */
/* eslint-disable no-irregular-whitespace */

export const MockGooglePhotosTakeoutAlbumMetadata = `
{
	"title": "My Event 2020",
	"description": "",
	"access": "protected",
	"date": {
		"timestamp": "1562471305",
		"formatted": "Jul 4, 2020, 12:00:00 AM UTC"
	},
	"location": "",
	"geoData": {
		"latitude": 0.0,
		"longitude": 0.0,
		"altitude": 0.0,
		"latitudeSpan": 0.0,
		"longitudeSpan": 0.0
	}
}
`;

export const MockGooglePhotosTakeoutImageMetadata = `
{
	"title": "Not_A_Real_Image.jpg",
	"description": "Header\\nAnd description.",
	"imageViews": "4",
	"creationTime": {
		"timestamp": "1630368756",
		"formatted": "Aug 31, 2021, 12:12:36 AM UTC"
	},
	"photoTakenTime": {
		"timestamp": "-1024974000",
		"formatted": "Jul 9, 1937, 9:00:00 PM UTC"
	},
	"geoData": {
		"latitude": 0.0,
		"longitude": 0.0,
		"altitude": 0.0,
		"latitudeSpan": 0.0,
		"longitudeSpan": 0.0
	},
	"geoDataExif": {
		"latitude": 0.0,
		"longitude": 0.0,
		"altitude": 0.0,
		"latitudeSpan": 0.0,
		"longitudeSpan": 0.0
	},
	"url": "https://lh3.googleusercontent.com/<FAKEPATH>",
	"googlePhotosOrigin": {
		"webUpload": {
			"computerUpload": {
			}
		}
	},
	"photoLastModifiedTime": {
		"timestamp": "1675297193",
		"formatted": "Feb 2, 2023, 12:19:53 AM UTC"
	}
}
`;
