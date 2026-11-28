const flag = process.env.REACT_APP_TLOM_DEV_TOOLS;

/**
 * Development tools (database reset) are visible when explicitly enabled with REACT_APP_TLOM_DEV_TOOLS=true
 * and hidden from production builds. Remove together with the it.tlom.dev backend package.
 */
export const DEV_TOOLS_ENABLED = flag === "true" || (flag !== "false" && process.env.NODE_ENV !== "production");
