# FejiInteriors

FejiInteriors is a demo interior design studio with a rotatable 3D room planner and a private request inbox. Visitors choose furniture, a layout, colors, and room dimensions, then send their design for a quote. Optionally, they can include a photo or one still from a room video. Supported mobile browsers offer camera capture through the device file picker.

The planner edits a built-in 3D room with manual dimensions. Photo and video inputs supply visual references to the designer. The app does not reconstruct a room from media, estimate measurements from a camera, process payments, or send email notifications.

## Preview on Windows

1. Open PowerShell in the project folder. Use Node.js 22.13 or newer.
2. If you do not already have a local admin key, run `Copy-Item .env.example .env` and set a personal test value for `ADMIN_KEY` in `.env`. Leave the GitHub values empty for local storage.
3. Run `npm.cmd run dev`. Open http://127.0.0.1:3000.
4. Open **3D Studio**, customize a room, and submit a test request using sample contact details. Open **Admin dashboard** in the footer and enter the same key. Local test submissions are stored in the ignored `.orders` folder.
5. Edit `contact.local.json` for local testing. To publish approved business contact details, put those details in `public/contact.json` on the source branch you deploy. Edit `public/index.html` for the studio description.

## Publish using GitHub and Vercel

1. Put the project files into your GitHub source repository. If you put them in a subfolder, select that subfolder as the Vercel Root Directory. Keep `.env`, `.orders`, and any real customer details out of the source repository.
2. For request storage, create or select a separate **private** GitHub repository. Initialize it with a README so the default branch exists. Use your existing storage folder if it is in the private repository. Keep that repository private, since order records include email addresses and room photos and commits retain file history.
3. Create a fine-grained GitHub token scoped to that private data repository with **Contents: Read and write**. The app uses the repository default branch, which must allow writes by that token.
4. In Vercel, choose **Add New Project** and import the source repository. Use the **Other** framework preset. Vercel serves `public/` and runs `api/requests.js` as a Node function. Leave the build command empty and select a supported Node.js version of 22 or newer.
5. Add these environment variables in Vercel and deploy:

   | Variable | Value |
   | --- | --- |
   | `ADMIN_KEY` | A unique random key for the studio administrator |
   | `GITHUB_DATA_REPO` | Private repository in `owner/name` form |
   | `GITHUB_DATA_TOKEN` | Fine-grained token from step 3 |
   | `GITHUB_DATA_DIR` | Folder path in that repository, such as `interiors/orders` |

6. On the Vercel URL, submit a test design and a contact message. Check the dashboard and verify the browser can open a reference photo. Vercel is the deployment host. GitHub Pages can serve static files but cannot run the request API.
7. In Vercel **Settings > Domains**, add the domain you already own and enter the DNS records Vercel shows at your domain provider. Verify HTTPS and repeat the test on the custom domain.

The request inbox shows the latest 50 entries. This GitHub-backed storage is intended for a small demo. A production studio handling customer information at higher volume should use a database and private object storage with access and retention controls.

- [GitHub token setup](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [Vercel GitHub deployment](https://vercel.com/docs/git/vercel-for-github)
- [Vercel custom domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain)



## Run the admin dashboard

Open http://127.0.0.1:3000/#admin in your browser. Enter the value after `ADMIN_KEY=` in your local `.env` file and select **Load requests**. On Vercel, use the key you saved in that project's environment variables. Keep each key private.

Submit a sample contact message and a sample design request. Both appear in the same inbox. You can open an attached room reference and set a request to **New**, **In review**, or **Completed**. The filter shows records in the selected status. Refresh by selecting **Load requests** again. To reply, use the customer's email in your preferred email app.

## Buy and connect a domain

1. Deploy first and test the generated Vercel URL. Check that the homepage loads and that both forms and the dashboard can read and write test requests.
2. Pick a domain and check its availability at Vercel or another registrar. Compare the first payment, renewal cost, and any privacy or transfer fees at checkout. Review the registrant details, renewal settings, and verification email. If the registrar requires an adult account holder, ask a parent or guardian to complete the purchase.
3. In Vercel, open **Project Settings > Domains**. Add the root domain and the `www` version if you want both, then choose the primary hostname. At the provider managing your DNS, copy the exact records Vercel displays. Preserve existing MX and email-related TXT records if you already receive mail on that domain.
4. Once Vercel shows the domain as verified, open it over HTTPS. Send a sample request through the custom domain and confirm it appears in the admin dashboard. Arrange the domain renewal before expiry.

### Where cPanel fits

cPanel is a control panel supplied by some hosting providers. It can manage hosted files, domains and DNS zones, mailboxes, and certificates. The Interiors dashboard inside the site manages customer requests.

For Vercel hosting, use GitHub for source code and Vercel for builds, environment variables, deployments, and the website HTTPS certificate. A domain bought from a registrar can point directly to Vercel. If your domain already uses cPanel-managed nameservers, **cPanel > Domains > Zone Editor** is where you can add the website DNS records Vercel gives you.

If you decide to host the application itself on a cPanel account, ask your provider whether the plan has **Application Manager** or **Setup Node.js App**, Node.js 22.13 or newer, and support for environment variables. That route needs provider-specific Node startup and proxy setup. Uploading static files to `public_html` serves the pages but leaves the request API unavailable. This project is configured for Vercel.

- [cPanel Node.js application setup](https://docs.cpanel.net/knowledge-base/web-services/how-to-install-a-node.js-application/)
- [Vercel domain and HTTPS setup](https://vercel.com/docs/domains/set-up-custom-domain)
- [ICANN domain renewal guidance](https://www.icann.org/resources/pages/domain-name-renewal-expiration-faqs-2018-12-07-en)

Vercel's Hobby plan is for personal, non-commercial use. For a live business taking customer orders, select a plan that allows commercial use. See [Vercel's fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines).


Source repository: https://github.com/Greatkeys/FejiInteriors. Use **fejiinteriors** as the Vercel project name if available, and use the assigned vercel.app URL for the demo. A custom domain can be connected later.
