export default defineEventHandler(async (event) => {
	if (event.method !== 'GET') return null;

	const token = process.env.MATOMO_TOKEN;
	if (!token) return {
		error: "Matomo token not set"
	};

	const query  = getQuery(event);
	const siteId = query.site_id || process.env.MATOMO_SITE_ID || '1';
	const start  = query.start;
	const end    = query.end;
	const method = query.method;

	if (!start || !end) return {
		error: "Missing date range"
	};

	const requestUrl = getRequestURL(event);
	const baseUrl    = process.env.MATOMO_URL || `${requestUrl.protocol}//${requestUrl.host}/matomo/`;
	const apiUrl     = baseUrl + 'index.php';

	const params = new URLSearchParams({
		module    : 'API',
		idSite    : String(siteId),
		period    : 'range',
		date      : `${start},${end}`,
		format    : 'JSON',
		token_auth: token
	});

	try {
		//generic method proxy (allowlist).
		if (method) {
			const allowed = new Set([
				'VisitsSummary.get',
				'Actions.get',
				'Events.getNameFromCategory'
			]);
			if (!allowed.has(method)) return {error: "Method not allowed"};

			const extraParams = new URLSearchParams(params.toString());
			extraParams.set('method', method);

			if (query.segment) extraParams.set('segment', query.segment);
			if (query.category) extraParams.set('category', query.category);
			if (query.idSubtable) extraParams.set('idSubtable', query.idSubtable);
			if (query.filter_limit) extraParams.set('filter_limit', query.filter_limit);
			extraParams.set('flat', '1');

			const res = await fetch(`${apiUrl}?${extraParams.toString()}`);
			return await res.json();
		}

		//default summary.
		const visitsRes  = await fetch(`${apiUrl}?${params.toString()}&method=VisitsSummary.get`);
		const actionsRes = await fetch(`${apiUrl}?${params.toString()}&method=Actions.get`);

		const visits  = await visitsRes.json();
		const actions = await actionsRes.json();

		return {
			visits,
			actions
		};
	}
	catch (e) {
		return {
			error: "Unable to fetch Matomo data"
		};
	}
});
