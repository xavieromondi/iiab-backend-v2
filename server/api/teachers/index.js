import {readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';


export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/teachers/teachers-data';

	// get teachers.
	if (event.method === 'GET') {
		//fetch all class files.
		let teacher_files = readdirSync(dir);

		//school id filter.
		if (getQuery(event).school) {
			const school_id = getQuery(event).school;
			teacher_files    = teacher_files.filter(teacher => teacher.includes(`_${school_id}`));
		}

		//return teachers.
		return teacher_files.map(teacher => {
			const filePath = join(dir, teacher);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get teachers.


	//create a teacher.
	else if (event.method === 'POST') {
		//get teacher id & verify.
		const body = await readBody(event);
		if (!body.name) return {
			error: "missing fields"
		};

		//update.
		const timestamp = new Date().getTime();
		body.modified   = timestamp;
		body.id         = timestamp;


		//build file name.
		const filename = timestamp + (body.school ? `_${body.school}` : '_##.json');

		//write file.
		try {

			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));

			return {
				success: "teacher registered successfully",
				data   : body
			};
		}
		catch (e) {
			return {
				error: "Unable to register teacher"
			};
		}
	} ///create a teacher.


	//update a teacher.
	else if (event.method === 'PUT') {
		//get request body & validate params.
		const body = await readBody(event);
		if (!body.id) return {
			error: "Missing teacher ID"
		};

		//teacher file.
		const teacher_file = readdirSync(dir).find(file => Number(file.split('_')[0]) === Number(body.id));
		if (!teacher_file) return {
			error: "Missing teacher data"
		};

		//update.
		body.modified = new Date().getTime();

		//build file name & path.
		let filename   = body.id + (body.school ? `_${body.school}` : '_##.json');
		const old_file = join(dir, teacher_file);
		const new_file = join(dir, filename);

		//update file.
		try {
			renameSync(old_file, new_file);
			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));
			return {
				success: "Teacher updated successfully.",
				data   : body
			};
		}
		catch (e) {
			return {
				error: "Unable to register teacher."
			};
		}
	} ///update a teacher.


	//delete teacher.
	else if (event.method === 'DELETE') {
		//validate id & get class id.
		const body = await readBody(event);
		if (!body.id) return {
			error: "Missing teacher ID"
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
				success: "Teacher deleted successfully."
			};
		}
		catch (e) {
			return {
				error: "Unable to delete teacher."
			};
		}
	} ///delete teacher.

	return null;
})