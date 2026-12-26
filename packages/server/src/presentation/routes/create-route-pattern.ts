export const ROUTE_PARAMETER = "__route_parameter__";


export function createRoutePattern(path: string): RegExp {
    const routePattern = new RegExp(`^${path.replaceAll(ROUTE_PARAMETER, "([^/]+)")}$`);
    return routePattern;
}
