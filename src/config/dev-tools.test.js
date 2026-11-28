/**
 * process.env.NODE_ENV is inlined at build time (webpack DefinePlugin), so production builds always
 * fold the flag to false; here only the REACT_APP_TLOM_DEV_TOOLS override can be exercised.
 */
describe("development tools flag", () => {
	const originalEnv = process.env;

	afterEach(() => {
		process.env = originalEnv;
		jest.resetModules();
	});

	function load(flag) {
		process.env = {...originalEnv};
		if (flag === undefined) delete process.env.REACT_APP_TLOM_DEV_TOOLS;
		else process.env.REACT_APP_TLOM_DEV_TOOLS = flag;
		jest.resetModules();
		return require("./dev-tools").DEV_TOOLS_ENABLED;
	}

	it("is available outside production builds by default", () => {
		expect(load(undefined)).toBe(true);
	});

	it("is available when the build asks for it", () => {
		expect(load("true")).toBe(true);
	});

	it("can be switched off explicitly", () => {
		expect(load("false")).toBe(false);
	});
});
