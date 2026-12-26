const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
      {
        test: /\.scss$/,
        use: [
          MiniCssExtractPlugin.loader,
          // icons/ is copied beside the stylesheet, so an address under it is left as it is.
          { loader: 'css-loader', options: { url: { filter: url => !url.startsWith('icons/') } } },
          'sass-loader',
        ],
      },
    ],
  },
  resolve: { extensions: ['.tsx', '.ts', '.js'], mainFiles: ['index'] },
};
