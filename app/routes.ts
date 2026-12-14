import { index, route, type RouteConfig } from '@react-router/dev/routes';
// `proof` is SPRINT-013 phase 1's hidden experiment page: no menu links to it, and its API answers 404 unless the flag is on.
export default [index('routes/home.tsx'),route('assistant','routes/assistant.tsx'),route('proof','routes/proof.tsx')] satisfies RouteConfig;
