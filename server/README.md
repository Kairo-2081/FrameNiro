# Reports service

FrameNiro's **Report a problem** sends here, and this files the report as an issue in a private repository. It runs as one Netlify function.

The app can't talk to GitHub itself: it would have to carry a key, and anyone could take the key out of it.

| Setting in Netlify | What it holds |
| --- | --- |
| `REPORTS_REPO` | The private repository for reports, such as `Kairo-2081/FrameNiro-reports` |
| `GITHUB_TOKEN` | A fine-grained token for that one repository, with **Issues: Read and write** and nothing else |

The project's base directory is `server`. Each address can send five reports in three minutes. When the token expires, reports stop arriving until it's replaced.
