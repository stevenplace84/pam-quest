// Stand-in for `phaser` in Node tests (only imported for types/constants by map data modules).
const stub: any = new Proxy(function () {}, { get: (_t, k) => (k === 'then' ? undefined : stub), apply: () => stub, construct: () => stub });
export default stub;
