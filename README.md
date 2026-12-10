# Zabbix plugin for Grafana

## Digia Iiris version

This is the Digia Iiris version of the grafana-zabbix plugin, based on upstream v6.12.0. It renames
the plugins so they can be installed next to the upstream plugin:

| Plugin         | Iiris ID                      | Upstream ID                             |
| -------------- | ----------------------------- | --------------------------------------- |
| App            | `iiris-zabbix-triggers-panel` | `alexanderzobnin-zabbix-app`            |
| Data source    | `iiris-zabbix-datasource`     | `alexanderzobnin-zabbix-datasource`     |
| Problems panel | `iiris-zabbix-problems-panel` | `alexanderzobnin-zabbix-triggers-panel` |

Iiris specific changes:

- Problems panel list layout: search, sorting, priority, category, maintenance and test alert
  filters, a problem details modal, a maintenance icon and Iiris defaults for new panels.
- Finnish and English texts based on the `iiris_language` local storage setting (`fi` by default).
- `<MATCH_ALL>` keyword in host, application, item tag, item and problem filters matches everything.
  It is not supported in the group filter and only applies when the group filter resolves to a
  value. An empty variable still matches nothing.
- User macros in trigger URLs are resolved from the host, its linked templates and global macros.
- `getMaintenances()` for the Iiris Grafana app panels (`maintenance.get` is allowed in the backend).

### Building a release

Run the release build from the repository root:

```bash
./iiris-build --release
```

The script needs `docker` and an authenticated `gcloud` (`gcloud auth login --update-adc`). It
reads the plugin signing token and allowed root URLs from the GCP secrets
`ci-grafana-access-policy-token` and `ci-grafana-plugin-rooturls` in project `digia-iiris-dev`,
then builds, signs and packages the plugin inside Docker (`Dockerfile.iiris-build`, linux/amd64
backend only).

The result is `iiris-zabbix-plugin.tar.gz`. Upload it to the GitHub release; the consuming
repository downloads the archive by this exact name. Use `--tar <file>` instead of `--release` to
write the archive under another name for testing, or run the script without options to only build
the image.

### Local development

Requirements: Node.js from `.nvmrc` (select it with `nvm use`), npm, Go matching `go.mod` and
[mage](https://magefile.org). `make install` does not install mage, so install it once:

```bash
go install github.com/magefile/mage@v1.17.2
```

Then use the Makefile targets, for example `make install`, `make build` and `make test`. `make build`
builds the frontend and the backend for the current platform into `dist/`, which is enough for a
local Grafana where `dist/` is linked under `data/plugins`. `make dist` also works, but builds the
backend for every platform. Restart Grafana after rebuilding the backend or changing a
`plugin.json` file.

---

[![Version](https://badge.fury.io/gh/grafana%2Fgrafana-zabbix.svg)](https://github.com/grafana/grafana-zabbix/releases)
[![Change Log](https://img.shields.io/badge/change-log-blue.svg?style=flat)](https://github.com/grafana/grafana-zabbix/blob/main/CHANGELOG.md)
[![Docs](https://img.shields.io/badge/docs-latest-red.svg?style=flat)](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/)

![Dashboard](https://user-images.githubusercontent.com/4932851/53799185-e1cdc700-3f4a-11e9-9cb4-8330f501b32e.png)

## Features

- Select multiple metrics [by using Regex](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/guides/#multiple-items-on-one-graph)
- Create interactive and reusable dashboards with [template variables](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/guides/templating/)
- Show events on graphs with [Annotations](http://docs.grafana.org/reference/annotations/)
- Display active problems with Triggers panel
- Transform and shape your data with [metric processing functions](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/reference/functions/) (Avg, Median, Min, Max, Multiply, Summarize, Time shift, Alias)
- Find problems faster with [Alerting](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/reference/alerting/) feature
- Mix metrics from multiple data sources in the same dashboard or even graph
- Per user authentication using Bearer tokens, so that Grafana respects the RBAC on Zabbix
- Discover and share [dashboards](https://grafana.com/dashboards) in the official library

See all features overview and dashboards examples at Grafana-Zabbix [Live demo](http://play.grafana-zabbix.org) site.
Visit [plugins page](https://grafana.com/plugins) at [grafana.com](http://grafana.com) and check out available Grafana data sources, panels and [dashboards](https://grafana.com/dashboards?dataSource=alexanderzobnin-zabbix-datasource).

## Installation

Install or upgrade by using `grafana cli` (on older Grafana versions that ship the standalone binary, use `grafana-cli` instead):

```sh
grafana cli plugins install alexanderzobnin-zabbix-app
```

Or see more installation and upgrade options in the [docs](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/#install-the-plugin).

## Getting started

First, [configure](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/configuration/) Zabbix data source. Then you can create your first dashboard with step-by-step [Getting started guide](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/guides/).

## Documentation

- [About](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/)
- [Installation](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/#install-the-plugin)
- [Getting Started](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/guides)
- [Templating](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/guides/templating)
- [Alerting](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/reference/alerting/)
- [Metric processing functions](https://grafana.com/docs/plugins/alexanderzobnin-zabbix-app/latest/reference/functions/)

## Community Resources, Feedback, and Support

- Found a bug? Want a new feature? Feel free to open an [issue](https://github.com/grafana/grafana-zabbix/issues/new).
- Have a question? You also can open issue, but for questions, it would be better to use [Grafana Community](https://community.grafana.com/) portal.
