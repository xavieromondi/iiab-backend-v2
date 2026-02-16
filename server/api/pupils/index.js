import {readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';


export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/pupils/pupils-data';

	// get pupils.
	if (event.method === 'GET') {
		//fetch all pupil files.
		let pupil_files = readdirSync(dir);

		//school id filter.
		if (getQuery(event).school) {
			const school_id = getQuery(event).school;
			pupil_files    = pupil_files.filter(pupil => pupil.includes(`_${school_id}`));
		}

		//return pupils.
		return pupil_files.map(pupil => {
			const filePath = join(dir, pupil);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get pupils.


	//create a pupil.
	else if (event.method === 'POST') {
		//get pupil id & verify.
		const body = await readBody(event);
		if (!body.name) return {
			error: "missing fields"
		};

		//update.
		const timestamp = new Date().getTime();
		body.modified   = timestamp;
		body.id         = timestamp;
		if (!body.pupil_id || String(body.pupil_id).trim() === '') body.pupil_id = `P${timestamp}`;


		//build file name.
		const filename = timestamp + (body.school ? `_${body.school}` : '_##.json');

		//write file.
		try {

			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));

			return {
				success: "pupil registered successfully",
				data   : body
			};
		}
		catch (e) {
			return {
				error: "Unable to register pupil"
			};
		}
	} ///create a pupil.


	//update a pupil.
	else if (event.method === 'PUT') {
		//get request body & validate params.
		const body = await readBody(event);
		if (!body.id) return {
			error: "Missing pupil ID"
		};

		//pupil file.
		const pupil_file = readdirSync(dir).find(file => Number(file.split('_')[0]) === Number(body.id));
		if (!pupil_file) return {
			error: "Missing pupil data"
		};

		//update.
		body.modified = new Date().getTime();

		//preserve or generate pupil_id if missing.
		if (!body.pupil_id || String(body.pupil_id).trim() === '') {
			const existing = JSON.parse(readFileSync(join(dir, pupil_file), 'utf8'));
			body.pupil_id = existing.pupil_id || `P${body.id}`;
		}

		//build file name & path.
		let filename   = body.id + (body.school ? `_${body.school}` : '_##.json');
		const old_file = join(dir, pupil_file);
		const new_file = join(dir, filename);

		//update file.
		try {
			renameSync(old_file, new_file);
			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));
			return {
				success: "pupil updated successfully.",
				data   : body
			};
		}
		catch (e) {
			return {
				error: "Unable to register pupil."
			};
		}
	} ///update a pupil.


	//delete pupil.
	else if (event.method === 'DELETE') {
		//validate id & get pupil id.
		const body = await readBody(event);
		if (!body.id) return {
			error: "Missing pupil ID"
		};

		//pupil file.
		const file = readdirSync(dir).find(file => Number(file.split('_')[0]) === Number(body.id));
		if (!file) return null;

		//build file path.
		const file_path = join(dir, file);

		//delete file.
		try {
			unlinkSync(file_path);
			return {
				success: "pupil deleted successfully."
			};
		}
		catch (e) {
			return {
				error: "Unable to delete pupil."
			};
		}
	} ///delete pupil.

	return null;
})
