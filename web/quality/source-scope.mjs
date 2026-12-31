// Shared eligibility contract for static scans and coverage (paths relative to repo).
export const coverageInclude = ["app/**/*.{ts,tsx,js,jsx}", "components/**/*.{ts,tsx,js,jsx}", "lib/**/*.{ts,tsx,js,jsx}", "proxy.ts", "../packages/*/src/**/*.{ts,tsx,js,jsx}"];
export const coverageExclude = ["**/*.{test,spec}.{ts,tsx,js,jsx}", "**/*.d.ts", "**/*.generated.*", "**/{__fixtures__,__tests__,generated}/**", "lib/test/**"];
export function exclusion(path) {
  if (!/\.(?:[cm]?[jt]sx?)$/.test(path)) return "non-code";
  if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(path) || /\/(__fixtures__|__tests__)\//.test(path) || path.startsWith("web/lib/test/")) return "test/fixture";
  if (/\.d\.ts$|\.generated\.|\/generated\//.test(path)) return "generated/data";
  if (/^web\/(app|components|lib)\//.test(path) || path === "web/proxy.ts" || /^packages\/[^/]+\/src\//.test(path)) return null;
  return "tooling/content/vendor";
}
