/** A part imports its own CSS; the bundler of the page collects it. */
declare module "*.css";
/** The bundler gives the address of the file. */
declare module "*.woff2?url" {
  const address: string;
  export default address;
}
