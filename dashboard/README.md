# Dashboard UI for FARS PANEL

Web UI for [FARS PANEL](https://github.com/FARS-PANEL/FARS): large-scale proxy management that supports both [Xray-core](https://github.com/XTLS/Xray-core) and
[WireGuard](https://www.wireguard.com/).

## Requirements

For development, you will only need Node.js installed on your environement.

### Node

[Node](http://nodejs.org/) is really easy to install & now include [NPM](https://npmjs.org/). This project has been developed on the Nodejs v20.x so if you faced any issue during installation that may
related to the node version, install Node with version >= v20

## Install

    Install the latest LTS version of Node.js
    git clone https://github.com/FARS-PANEL/FARS.git
    `bash cd panel/dashboard`
    `bash curl -fsSL https://bun.sh/install | bash`
    `bash bun install`

### Configure app

Copy `example.env` to `.env` then set the backend api address:

    VITE_BASE_API=https://somewhere.com/

#### Environment variables

| Name          | Description                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------- |
| VITE_BASE_API | The api url of the deployed backend ([FARS PANEL](https://github.com/FARS-PANEL/FARS.git)) |

## Start development server

    bun dev

## Simple build for production

    bun build

## Contribution

Feel free to contribute. Go on and fork the project. After commiting the changes, make a PR. It means a lot to us.

## Advertising configuration

Edit the root `Ad.ntml` HTML file on GitHub's `main` branch to change the square
sidebar ad. The header uses its `title` and `description` metadata. Both links
use the HTTPS Telegram URL in `advertising-url`. The sidebar renders HTML and
inline CSS in a sandboxed frame, with embedded data images supported.

The dashboard checks GitHub every minute and falls back to the installed copy
when GitHub is unavailable. The build copies the same template to
`dashboard/build/statics/Ad.ntml`. If that file is missing, dashboard requests
return HTTP 503. Restore the file from the release to recover.
