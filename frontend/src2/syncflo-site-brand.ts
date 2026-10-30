/**
 * Syncflo Custom Theme — per-site brand (Fuse or NestERP).
 *
 * One fork serves both products. The brand is read from the site itself: a site
 * with the fuse_theme app installed is a Fuse site, every other site is NestERP.
 * get_versions is whitelisted for any logged-in user, so presenter and shop-floor
 * logins see the brand too (a settings doctype would be System Manager only).
 *
 * On a Fuse site this sets <html data-syncflo-brand="fuse"> (the CSS overrides key
 * off it) and swaps the chart palette to Fuse's. NestERP keeps the defaults that
 * syncflo-custom-chart-palette.ts and syncflo-custom-overrides.css already apply.
 *
 * main.ts waits for `siteBrand` before mounting, so the first chart paints in the
 * right palette. It never rejects and gives up after BRAND_TIMEOUT_MS, so a slow or
 * failed call (shared dashboards, logged out) still mounts the app as NestERP.
 */

import { COLOR_MAP } from './charts/colors'
import { FUSE_PALETTE } from './syncflo-custom-chart-palette'

export type SiteBrand = 'fuse' | 'nest'

const BRAND_TIMEOUT_MS = 2000

async function detectBrand(): Promise<SiteBrand> {
	try {
		const response = await fetch('/api/method/frappe.utils.change_log.get_versions', {
			credentials: 'same-origin',
		})
		if (!response.ok) return 'nest'
		const data = await response.json()
		return data?.message?.fuse_theme ? 'fuse' : 'nest'
	} catch (e) {
		console.warn('[Syncflo] site brand lookup failed:', e)
		return 'nest'
	}
}

function applyBrand(brand: SiteBrand) {
	if (brand !== 'fuse') return
	document.documentElement.dataset.syncfloBrand = 'fuse'
	Object.assign(COLOR_MAP, FUSE_PALETTE)
}

export const siteBrand: Promise<SiteBrand> = Promise.race([
	detectBrand(),
	new Promise<SiteBrand>((resolve) => setTimeout(() => resolve('nest'), BRAND_TIMEOUT_MS)),
]).then((brand) => {
	applyBrand(brand)
	return brand
})
