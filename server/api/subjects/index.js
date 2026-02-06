import {readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';


export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/subjects/subjects-data';

	// get subjects.
	if (event.method === 'GET') {
		//fetch all subject files.
		let subject_files = readdirSync(dir);

		//return subjects.
		return subject_files.map(subject => {
			const filePath = join(dir, subject);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get subjects.


	//create | update a subject.
	else if (['POST', 'PUT'].includes(event.method)) {
		//get subject data.
		const body = await readBody(event);
		if (!body.id) body.id = new Date().getTime();

		//build file name.
		const filename = body.id + '.json';

		//update.
		body.modified = new Date().getTime();

		//write | update file.
		try {
			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));
			return {
				success: "subject added successfully.",
				data   : body
			};
		}
		catch (e) {
			return {error: "Unable to add subject."};
		}
	} ///create | update a subject.


	//delete a subject.
	else if (event.method === 'DELETE') {
		//get subject data.
		const body = await readBody(event);
		if (!body.id) return {error: "missing ID"};

		//build file path.
		const file_path = join(dir, body.id + '.json');

		//delete file.
		try {
			unlinkSync(file_path);
			return {success: "subject deleted"};
		}
		catch (e) {
			return {error: "Unable to delete subject."};
		}
	} ///delete an subject.

	//default return.
	return null;
})