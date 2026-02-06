import {readdirSync, readFileSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';


export default defineEventHandler(async (event) => {

	//directory.
	const dir = './server/api/users/users-data';

	// get users.
	if (event.method === 'GET') {
		//fetch all user files.
		let user_files = readdirSync(dir);

		//return users.
		return user_files.map(user => {
			const filePath = join(dir, user);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get users.


	//create | update a user.
	else if (['POST', 'PUT'].includes(event.method)) {
		//get user data.
		const body = await readBody(event);
		if (!body.id) return null;

		//build file name.
		const filename = body.id + '.json';

		//write | update file.
		try {
			writeFileSync(`${dir}/${filename}`, JSON.stringify(body, null, 2));
			return true;
		}
		catch (e) {
			return null;
		}
	} ///create | update a user.


	//delete a user.
	else if (event.method === 'DELETE') {
		//validate id & get class id.
		if (!getQuery(event).id) return null;

		//file.
		const file = readdirSync(dir).find(file => Number(file.split('.')[0]) === Number(getQuery(event).id));
		if (!file) return null;

		//build file name.
		const file_path = join(dir, file);

		//delete file.
		try {
			unlinkSync(file_path);
			return true;
		}
		catch (e) {
			return null;
		}
	} ///delete a user.

	//default return.
	return null;
})