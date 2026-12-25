/**
 * Caps how far the phone's "font size" setting can enlarge app text, so layouts
 * don't break on devices set to very large fonts. Text still grows up to 1.25x.
 * Only touches our own source; an explicit maxFontSizeMultiplier wins.
 */
module.exports = ({ types: t }) => ({
  name: "max-font-scale",
  visitor: {
    JSXOpeningElement(path, state) {
      const file = state.filename || "";
      if (file.includes("node_modules") || !/[\\/]src[\\/]|App\.tsx$/.test(file)) return;
      const { name, attributes } = path.node;
      if (!t.isJSXIdentifier(name) || (name.name !== "Text" && name.name !== "TextInput")) return;
      if (attributes.some((a) => t.isJSXAttribute(a) && a.name.name === "maxFontSizeMultiplier")) return;
      // First position, so spread props supplied by callers can still override it.
      attributes.unshift(
        t.jsxAttribute(t.jsxIdentifier("maxFontSizeMultiplier"), t.jsxExpressionContainer(t.numericLiteral(1.25))),
      );
    },
  },
});
