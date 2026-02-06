import {readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';


export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/regions/regions-data';

	// get regions.
	if (event.method === 'GET') {
		//fetch all region files.
		let region_files = readdirSync(dir);

		//return regions.
		return region_files.map(region => {
			const filePath = join(dir, region);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get regions.


	//create | update a region.
	else if (['POST', 'PUT'].includes(event.method)) {
		//get region data.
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
				success: "region added successfully.",
				data   : body
			};
		}
		catch (e) {
			return {error: "Unable to add region."};
		}
	} ///create | update a region.


	//delete a region.
	else if (event.method === 'DELETE') {
		//get region data.
		const body = await readBody(event);
		if (!body.id) return {error: "missing ID"};

		//build file path.
		const file_path = join(dir, body.id + '.json');

		//delete file.
		try {
			unlinkSync(file_path);
			return {success: "region deleted"};
		}
		catch (e) {
			return {error: "Unable to delete region."};
		}
	} ///delete an region.

	//default return.
	return null;
})