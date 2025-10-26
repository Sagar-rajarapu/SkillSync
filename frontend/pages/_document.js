import Document, { Html, Head, Main, NextScript } from 'next/document';

class MyDocument extends Document {
  static async getInitialProps(ctx) {
    const initialProps = await Document.getInitialProps(ctx);
    return { ...initialProps };
  }

  render() {
    return (
      <Html lang="en">
        <Head>
          <meta charSet="utf-8" />
          <meta name="theme-color" content="#000000" />
          <link rel="icon" href="img/SkillSync_logo.png" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="img/SkillSync_logo.png" />
          <meta name="application-name" content="SkillSync ATS" />
          <meta name="apple-mobile-web-app-title" content="SkillSync ATS" />
          {/* CSP is now handled in next.config.js */}
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument; 