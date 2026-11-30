export const SITE_URL = 'https://tokeko.specy.app';

/** The same Person specy.app defines; the shared `@id` makes it one entity across all the sites. */
const AUTHOR = {
	'@type': 'Person',
	'@id': 'https://specy.app/#person',
	name: 'Enrico Menichelli',
	alternateName: 'Specy',
	url: 'https://specy.app',
	sameAs: ['https://github.com/Specy']
} as const;

export function toAbsoluteUrl(pathname: string) {
	return `${SITE_URL}${pathname.startsWith('/') ? '' : '/'}${pathname}`;
}

/** `</script>` inside a JSON string would close the surrounding tag; escaping the three
 *  characters that can do that keeps it valid JSON but inert as markup. */
export function serializeJsonLd(value: unknown) {
	return JSON.stringify(value)
		.replace(/</g, '\\u003c')
		.replace(/>/g, '\\u003e')
		.replace(/&/g, '\\u0026');
}

export function softwareApplicationLd() {
	return {
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		name: 'Tokeko',
		description:
			'Write a grammar and watch an LR(0), SLR(1), LALR(1), or LR(1) parser build its tables and parse your input step by step, in the browser.',
		url: SITE_URL,
		applicationCategory: 'EducationalApplication',
		operatingSystem: 'Any (web browser)',
		offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
		featureList: [
			'LR(0), SLR(1), LALR(1), and LR(1) parser generation from your own grammar',
			'FIRST and FOLLOW set visualisation',
			'Automaton, ACTION and GOTO table inspection',
			'Step by step parse trace of an input string'
		],
		author: AUTHOR,
		sameAs: ['https://github.com/Specy/tokeko', 'https://github.com/Specy/dotlr']
	};
}

export const DOCS_ROOT_PATH = '/docs/dotlr';

/** Same image the homepage uses for its preview. */
export const SOCIAL_IMAGE_URL = toAbsoluteUrl('/images/tokeko-result-wide.webp');

export function docsTitle(pageTitle: string) {
	return `${pageTitle} | Tokeko docs`;
}

export function docsTechArticleLd({
	headline,
	description,
	url
}: {
	headline: string;
	description: string;
	url: string;
}) {
	return {
		'@context': 'https://schema.org',
		'@type': 'TechArticle',
		headline,
		description,
		url,
		mainEntityOfPage: url,
		image: SOCIAL_IMAGE_URL,
		inLanguage: 'en',
		author: AUTHOR,
		publisher: { '@type': 'Organization', name: 'Tokeko', url: SITE_URL },
		isPartOf: { '@type': 'WebSite', name: 'Tokeko', url: SITE_URL }
	};
}

export function breadcrumbListLd(items: { name: string; url: string }[]) {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: item.url
		}))
	};
}
