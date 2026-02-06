import {readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';


export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/schools/schools-data';

	// get schools.
	if (event.method === 'GET') {
		//fetch all class files.
		let school_files = readdirSync(dir);

		//region id filter.
		if (getQuery(event).region) {
			const region_id = getQuery(event).region;
			school_files    = school_files.filter(school => school.includes(`_${region_id}`));
		}

		//return schools.
		return school_files.map(school => {
			const filePath = join(dir, school);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get schools.


	//create a school.
	else if (event.method === 'POST') {
		//get school id & verify.
		const body = await readBody(event);
		if (!body.name) return {
			error: "missing fields"
		};

		//update.
		const timestamp = new Date().getTime();
		body.modified   = timestamp;
		body.id         = timestamp;


		//build file name.
		const filename = timestamp + (body.region ? `_${body.region}` : '_##.json');

		//write file.
		try {

			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));

			return {
				success: "School registered successfully",
				data   : body
			};
		}
		catch (e) {
			return {
				error: "Unable to register school"
			};
		}
	} ///create a school.


	//update a school.
	else if (event.method === 'PUT') {
		//get request body & validate params.
		const body = await readBody(event);
		if (!body.id) return {
			error: "Missing school ID"
		};

		//school file.
		const school_file = readdirSync(dir).find(file => Number(file.split('_')[0]) === Number(body.id));
		if (!school_file) return {
			error: "Missing school data"
		};

		//update.
		body.modified = new Date().getTime();

		//build file name & path.
		let filename   = body.id + (body.region ? `_${body.region}` : '_##.json');
		const old_file = join(dir, school_file);
		const new_file = join(dir, filename);

		//update file.
		try {
			renameSync(old_file, new_file);
			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));
			return {
				success: "School updated successfully.",
				data   : body
			};
		}
		catch (e) {
			return {
				error: "Unable to register school."
			};
		}
	} ///update a school.


	//delete school.
	else if (event.method === 'DELETE') {
		//validate id & get class id.
		const body = await readBody(event);
		if (!body.id) return {
			error: "Missing school ID"
		};

		//class file.
		const file = readdirSync(dir).find(file => Number(file.split('_')[0]) === Number(body.id));
		if (!file) return null;

		//build file path.
		const file_path = join(dir, file);

		//delete file.
		try {
			unlinkSync(file_path);
			return {
				success: "School deleted successfully."
			};
		}
		catch (e) {
			return {
				error: "Unable to delete school."
			};
		}
	} ///delete school.

	return null;
})