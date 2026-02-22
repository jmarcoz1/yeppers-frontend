export interface MethodColors {
  bg: string;
  bgFaded: string;
  border: string;
  text: string;
}

const SWAGGER_METHOD_COLORS: Record<string, MethodColors> = {
  GET: { bg: "#61affe", bgFaded: "rgba(97,175,254,0.1)", border: "rgba(97,175,254,0.3)", text: "#fff" },
  POST: { bg: "#49cc90", bgFaded: "rgba(73,204,144,0.1)", border: "rgba(73,204,144,0.3)", text: "#fff" },
  PUT: { bg: "#fca130", bgFaded: "rgba(252,161,48,0.1)", border: "rgba(252,161,48,0.3)", text: "#fff" },
  DELETE: { bg: "#f93e3e", bgFaded: "rgba(249,62,62,0.1)", border: "rgba(249,62,62,0.3)", text: "#fff" },
  PATCH: { bg: "#50e3c2", bgFaded: "rgba(80,227,194,0.1)", border: "rgba(80,227,194,0.3)", text: "#fff" },
  OPTIONS: { bg: "#0d5aa7", bgFaded: "rgba(13,90,167,0.1)", border: "rgba(13,90,167,0.3)", text: "#fff" },
  HEAD: { bg: "#9012fe", bgFaded: "rgba(144,18,254,0.1)", border: "rgba(144,18,254,0.3)", text: "#fff" },
  TRACE: { bg: "#6b6b6b", bgFaded: "rgba(107,107,107,0.1)", border: "rgba(107,107,107,0.3)", text: "#fff" },
};

const DEFAULT_COLORS: MethodColors = SWAGGER_METHOD_COLORS.GET;

export function getMethodColors(method: string): MethodColors {
  return SWAGGER_METHOD_COLORS[method.toUpperCase()] ?? DEFAULT_COLORS;
}
