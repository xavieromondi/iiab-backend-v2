import {readdirSync, readFileSync, writeFileSync, unlinkSync} from "fs";
import {join} from "path";

export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/files/files-data';

	// get videos.
	if (event.method === 'GET') {

		//get file name
		const filename = getQuery(event).file;
		if (filename) {
			try {
				const filePath = join(dir, filename);
				const file     = readFileSync(filePath);

				// Set appropriate video headers
				setResponseHeaders(event, {
					'Content-Type'  : 'video/mp4',
					'Content-Length': file.length,
					'Cache-Control' : 'public, max-age=31536000'
				});

				//return file.
				return file;
			}
			catch (error) {
				throw createError({
					statusCode   : 404,
					statusMessage: `File not found: ${filename}`
				});
			}
		}


		//get multiple files.
		try {
			//handle query.
			const query   = getQuery(event);
			const user_id = query.id;
			if (!user_id) return [];


			// files.
			const files     = readdirSync(dir);
			const userFiles = files.filter(file => file.includes(user_id));

			// Filter out any non-file items and create URLs
			const fileUrls = userFiles.map(file => {
				//build file path.
				const filePath = join(dir, file);

				// return.
				return {
					name: file,
					url : `files/files-data/${file}`,
				};
			});

			//return files.
			return {
				files: fileUrls
			};
		}
		catch (e) {
			return {
				error: "file fetch error"
			};
		}

		//empty files.
		return {
			error: "No files available"
		};
	} ///get videos.


	// save video file
	else if (event.method === 'POST') {
		try {
			const formData = await readMultipartFormData(event);

			//np file selected.
			if (!formData.length) {
				return {
					error: "No file selected"
				}
			}

			//get user id.
			const user_id = formData[0].name;

			//get video file.
			let filename   = formData[0].filename.replace(/[^a-zA-Z0-9.\-_]/g, '_');
			const filePath = join(dir, user_id + '_' + filename);

			//save file.
			try {
				//write file.
				writeFileSync(filePath, formData[0].data);
				//return file data.
				return {
					success: 'File uploaded successfully',
					name   : filename,
					url    : `/api/files?file=${encodeURIComponent(filename)}`
				};
			}
			catch (e) {
				//log error.
				console.log(e);

				//return.
				return {
					error: "Unable to write file."
				}
			}

		}
		catch (e) {
			console.log(e);
			return {
				error: "Unable to write file.."
			}
		}
	} //save video file.


	// delete video file
	else if (event.method === 'DELETE') {
		try {
			//get file id.
			const file_id = getQuery(event).id;
			if (!file_id) return {error: "invalid file id"};

			// build file path
			const filePath = join(dir, file_id);

			// Delete the file
			unlinkSync(filePath);

			//return.
			return {success: "File deleted successfully."};
		}
		catch (e) {
			return {error: "Unable to delete file.."};
		}
	} //delete video file.

	//return.
	return null;
})