import {readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';


export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/class_types/class_types-data';

	// get class types.
	if (event.method === 'GET') {
		//fetch all class type files.
		let class_type_files = readdirSync(dir);

		//return class types.
		return class_type_files.map(class_type => {
			const filePath = join(dir, class_type);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get class_types.


	//create | update a class_type.
	else if (['POST', 'PUT'].includes(event.method)) {
		//get class_type data.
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
				success: "class type added successfully.",
				data   : body
			};
		}
		catch (e) {
			return {error: "Unable to add class type."};
		}
	} ///create | update a class_type.


	//delete a class_type.
	else if (event.method === 'DELETE') {
		//get class_type data.
		const body = await readBody(event);
		if (!body.id) return {error: "missing ID"};

		//build file path.
		const file_path = join(dir, body.id + '.json');

		//delete file.
		try {
			unlinkSync(file_path);
			return {success: "class type deleted"};
		}
		catch (e) {
			return {error: "Unable to delete class type."};
		}
	} ///delete an class_type.

	//default return.
	return null;
})