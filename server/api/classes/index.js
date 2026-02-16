import {readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';


export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/classes/classes-data';

	// get classes.
	if (event.method === 'GET') {
		//fetch all class files.
		let class_files = readdirSync(dir);

		//school id filter.
		if (getQuery(event).school) {
			const school_id = getQuery(event).school;
			class_files    = class_files.filter(_class => _class.includes(`_${school_id}`));
		}

		//return classes.
		return class_files.map(_class => {
			const filePath = join(dir, _class);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get classes.


	//create a class.
	else if (event.method === 'POST') {
		//get class id & verify.
		const body = await readBody(event);
		if (!body.name || !body.group) return {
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
				success: "class registered successfully",
				data   : body
			};
		}
		catch (e) {
			return {
				error: "Unable to register class"
			};
		}
	} ///create a class.


	//update a class.
	else if (event.method === 'PUT') {
		//get request body & validate params.
		const body = await readBody(event);
		if (!body.id) return {
			error: "Missing class ID"
		};

		//class file.
		const class_file = readdirSync(dir).find(file => Number(file.split('_')[0]) === Number(body.id));
		if (!class_file) return {
			error: "Missing class data"
		};

		//update.
		body.modified = new Date().getTime();

		//build file name & path.
		let filename   = body.id + (body.school ? `_${body.school}` : '_##.json');
		const old_file = join(dir, class_file);
		const new_file = join(dir, filename);

		//update file.
		try {
			renameSync(old_file, new_file);
			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));
			return {
				success: "class updated successfully.",
				data   : body
			};
		}
		catch (e) {
			return {
				error: "Unable to register class."
			};
		}
	} ///update a class.


	//delete class.
	else if (event.method === 'DELETE') {
		//validate id & get class id.
		const body = await readBody(event);
		if (!body.id) return {
			error: "Missing class ID"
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
				success: "class deleted successfully."
			};
		}
		catch (e) {
			return {
				error: "Unable to delete class."
			};
		}
	} ///delete class.

	return null;
})
