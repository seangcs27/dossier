const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const base = require('./webpack.base');

module.exports = {
  ...base,
  entry: {
    app: './src/web/index.ts',
  },
  output: {
    path: path.resolve(__dirname, 'dist/web'),
    filename: '[name].js',
    clean: true,
  },
  plugins: [
    new MiniCssExtractPlugin({ filename: 'styles.css' }),
    new CopyPlugin({
      patterns: [
        { from: 'src/web/index.html', to: 'index.html' },
        { from: 'icons', to: 'icons' },
        { from: 'src/shared/generated/operator-details', to: 'operator-details' },
        { from: 'src/shared/generated/branch-icons', to: 'branch-icons' },
        { from: 'src/shared/generated/class-icons', to: 'class-icons', noErrorOnMissing: true },
        // Self-hosted WebP card art. Same deal as branch-icons: the build downloads and
        // re-encodes it, the page reads it from its own origin. noErrorOnMissing so a
        // build on a machine that has never baked them still succeeds — the cards fall
        // back to the CDN.
        { from: 'src/shared/generated/portraits', to: 'portraits', noErrorOnMissing: true },
        { from: 'src/shared/generated/faction-logos', to: 'faction-logos', noErrorOnMissing: true },
        { from: 'src/shared/generated/item-icons', to: 'item-icons', noErrorOnMissing: true },
        { from: 'src/shared/generated/elite-icons', to: 'elite-icons', noErrorOnMissing: true },
        { from: 'src/shared/generated/potential-icons', to: 'potential-icons', noErrorOnMissing: true },
        { from: 'src/shared/generated/event-banners', to: 'event-banners', noErrorOnMissing: true },
        { from: 'src/shared/generated/endfield/portraits', to: 'endfield/portraits', noErrorOnMissing: true },
        { from: 'src/shared/generated/endfield/splash', to: 'endfield/splash', noErrorOnMissing: true },
        { from: 'src/shared/generated/endfield/frames', to: 'endfield/frames', noErrorOnMissing: true },
        { from: 'src/shared/generated/endfield/icons', to: 'endfield/icons', noErrorOnMissing: true },
        { from: 'src/shared/generated/endfield/operator-details', to: 'endfield/operator-details', noErrorOnMissing: true },
        { from: 'src/shared/generated/ptn/figures', to: 'ptn/figures', noErrorOnMissing: true },
        { from: 'src/shared/generated/ptn/sinner-details', to: 'ptn/sinner-details', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/figures', to: 'holodori/figures', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/jackets', to: 'holodori/jackets', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/card-art', to: 'holodori/card-art', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/card-full', to: 'holodori/card-full', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/card-hd', to: 'holodori/card-hd', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/card-details', to: 'holodori/card-details', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/holomem-details', to: 'holodori/holomem-details', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/stickers', to: 'holodori/stickers', noErrorOnMissing: true },
        { from: 'src/shared/generated/holodori/icons', to: 'holodori/icons', noErrorOnMissing: true },
        { from: 'src/shared/generated/talent/outfits', to: 'talent/outfits', noErrorOnMissing: true },
        { from: 'src/shared/generated/fgo/figures', to: 'fgo/figures', noErrorOnMissing: true },
      ],
    }),
  ],
};
