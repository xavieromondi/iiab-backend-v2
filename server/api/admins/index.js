import {readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'fs';
import {join} from 'path';
import {createHash} from 'crypto';


export default defineEventHandler(async (event) => {

	//Json File Hash Generator.
	function getJsonFileHash(param1, param2) {
		//generate admin hash.
		const admin_hash = createHash('sha256');
		admin_hash.update(param1 + param2);
		return admin_hash.digest('hex') + '.json';
	}


	//directory.
	const dir = './server/api/admins/admins-data';


	// get admins.
	if (event.method === 'GET') {
		//fetch all admin files.
		let files = readdirSync(dir);

		//return admins.
		return files.map(admin => {
			const filePath = join(dir, admin);
			return JSON.parse(readFileSync(filePath, 'utf8'));
		});
	} ///get admins.


	//admin login | new Admin.
	else if (event.method === 'POST') {

		//get post data.
		const body = await readBody(event);

		//admin login.
		if (body.login) {
			//check params.
			if (!body.username || !body.password) return {error: "Invalid credentials"}

			//get credentials & generate hash.
			const username  = String(body.username);
			const password  = String(body.password);
			const file_name = getJsonFileHash(username, password);

			//login.
			if (readdirSync(dir).find(admin_file => admin_file === file_name)) return {success: "Welcome, "+username};
			else return {
				error: "wrong username / password"
			};
		}//admin login.


		//create admin.
		if (!body.username || !body.password) return {
			error: "missing username / password"
		};

		//get credentials & generate hash.
		const username  = String(body.username);
		const password  = String(body.password);
		const file_name = getJsonFileHash(username, password);

		//build admin data.
		const now        = new Date().getTime();
		const admin_data = {
			username: username,
			id      : now,
			modified: now,
		}

		//write file.
		try {
			writeFileSync(`${dir}/${file_name}`, JSON.stringify(admin_data, null, 2));
			return {
				success: "admin added successfully",
				data   : admin_data
			};
		}
		catch (e) {
			return {
				error: "unable to save file"
			};
		}
	} ///admin login | new Admin.


	//update an admin.
	else if (event.method === 'PUT') {
		//get user data.
		const body = await readBody(event);
		if ((!body.username || !body.password) || (!body.new_username && !body.new_password)) return {
			error: "missing username / password"
		};


		//get credentials & generate hash.
		const username  = String(body.username);
		const password  = String(body.password);
		const file_name = getJsonFileHash(username, password);


		//get admin file
		const admin_file = readdirSync(dir).find(file => file === file_name);
		if (!admin_file) return {
			error: "Missing Admin data"
		};


		//update.
		body.modified = new Date().getTime();
		if (!body.id) body.id = body.modified;


		//generate new admin hash.
		const new_file_name = getJsonFileHash((body.new_username || username), (body.new_password || password));
		const old_file      = join(dir, admin_file);
		const new_file      = join(dir, new_file_name);


		//update file.
		try {
			//rename file.
			renameSync(old_file, new_file);

			//admin data.
			const admin_data = {
				id      : body.id,
				username: body.new_username || body.username,
				modified: body.modified,
			}
			writeFileSync(`${dir}/${new_file_name}`,
				JSON.stringify(admin_data, null, 2));
			//return.
			return {
				success: "Admin updated successfully",
				data   : admin_data
			};
		}
		catch (e) {
			return {
				error: "Unable to update Admin."
			};
		}
	} ///update an admin.


	//delete an admin.
	else if (event.method === 'DELETE') {

		//get admin data & validate.
		const body = await readBody(event);
		if (!body.username || !body.password) return {
			error: "missing username / password"
		};

		//credentials.
		const username = String(body.username);
		const password = String(body.password);

		//get admin file.
		const file_name = getJsonFileHash(username, password);
		const file      = readdirSync(dir).find(file => file === file_name);
		if (!file) return {
			error: "user missing"
		};

		//build file path.
		const file_path = join(dir, file);

		//delete file.
		try {
			unlinkSync(file_path);
			return {
				success: "admin deleted successfully"
			};
		}
		catch (e) {
			return {
				error: "unable to delete admin"
			};
		}
	} ///delete an admin.


	//default return.
	return null;
})