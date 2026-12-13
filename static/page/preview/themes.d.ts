// The ADS theme files are plain modules exporting one CSS string each (no type entry of their own).
declare module '@atlaskit/tokens/dist/esm/artifacts/themes/*' {
  const css: string;
  export default css;
}
