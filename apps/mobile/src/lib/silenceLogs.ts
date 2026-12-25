// Release builds: debug logging costs time on the JS thread, so turn it off.
if (!__DEV__) {
  console.log = () => {};
  console.debug = () => {};
  console.info = () => {};
}
