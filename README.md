# Pet Store Performance Testing Framework (k6)

A distributed, containerized performance and load-testing suite designed for the Pet Store API ecosystem. This framework leverages **Grafana k6** alongside an advanced arrival-rate execution engine to benchmark system resilience, validate Service Level Agreements (SLAs), and export customized visual quality gate dashboards.

## 🏗️ Architecture & Folder Structure

The repository isolates modular domain testing specs (User, Pet, Store) aggregated via main domain entry points and executed collectively by a global test runner.

```text
pet_store/
├── Dockerfile                   # Multi-stage k6 runner definition
├── docker-compose.yaml          # Orchestrates execution and environment variables
├── config.js                    # Global SLA metrics, targets, and workload constants
├── main.js                      # Central test controller & custom HTML report compiler
├── helpers/
│   └── requestCountHelper.js    # Runtime validation metrics & temporal checks
├── data/
│   └── petDetails.csv           # Parameterized test data injection
└── tests/
    ├── pet/                     # Pet domain test scripts & aggregation entry point
    ├── store/                   # Store domain test scripts & aggregation entry point
    └── user/                    # User domain test scripts & aggregation entry point

```

## 📊 Workload Configurations & SLAs

The framework operates under a predictive `ramping-arrival-rate` model to measure system throughput accurately, preventing Virtual User (VU) bottleneck limitations.

### Global SLA Metrics

* **90th Percentile Tail Latency ($p90$):** $< 750\text{ ms}$
* **Target Error Rate Boundary:** $< 2\%$ ($0.02$)
* **Throughput Tolerance Floor:** $90\%$ ($0.0.9$) of expected iteration bounds.

### Target Transaction Profiles

Workload volumes are balanced across individual endpoints using a unified scale factor (`TARGET_LOAD`). Standard transaction baselines are computed over a **10-second** (`GLOBAL_TIME_UNIT`) sliding window:

| Scenario / Exec Target | Transaction Target Type | Base TPS | Time Unit |
| --- | --- | --- | --- |
| `getFindByStatus` | `GET /pet/findByStatus` | 5.6 | 10s |
| `addUpdateAndDeletePets` | `POST` / `PUT` / `DELETE` `/pet` | 1.2 | 10s |
| `getUserLogin` | `GET /user/login` | 0.5 | 10s |
| `getUserLogout` | `GET /user/logout` | 0.5 | 10s |
| `createUpdateAndDeleteUsers` | `POST` / `GET` / `DELETE` `/user` | 1.2 | 10s |
| `getStoreInventory` | `GET /store/inventory` | 1.2 | 10s |
| `createUpdateAndDeleteOrder` | `POST` / `DELETE` `/store/order` | 1.2 | 10s |


## ⚡ Local Setup & Execution

### Prerequisites

* Docker Engine v20.10+
* Docker Compose v2.0+

### Execution Workflow

The lifecycle of each run transitions dynamically through three automated runtime steps: **Ramp-Up**, **Hold Duration**, and **Tear-Down**.

To spin up the runner container and kick off the suite, execute:

```bash
docker compose up --build
```

### Dynamic Environment Injectors

Modify runtime constraints directly inside your `docker-compose.yaml` configuration profile or inject them inline:

```yaml
environment:
  - RAMP_UP=30          # Warm-up phase duration (seconds)
  - HOLD_DURATION=60    # Steady peak capacity phase (seconds)
  - TEAR_DOWN=30        # Graceful wind-down phase (seconds)
  - TARGET_LOAD=0.25    # Proportional scaling modifier for base TPS
  - PET_HOST=[https://petstore.swagger.io](https://petstore.swagger.io) # Target system base endpoint URI

```

## 📈 Reports & Quality Gate Dashboards

Upon test finalization, the framework processes raw k6 JSON stream structures and autogenerates an actionable, production-grade **Automated Test Metrics Dashboard** written out directly to your shared local volume workspace (`./reports`).

### Artifact Outputs

1. **`stdout`:** Direct ANSI-color metrics wrap-up reporting explicitly to the pipeline CLI shell.
2. **`reports/summary.json`:** Comprehensive raw JSON data telemetry string containing absolute hardware and runtime objects.
3. **`reports/performance_report.html`:** Tailwinds-styled responsive presentation dashboard mapping critical system health.

### Quality Gate Safeguards

The custom HTML builder implements automated code checks to evaluate downstream service health directly inside the document tree:

* **User Failure Safeguards:** Automatically marks status to `FAILED` if user creation error rates surpass the maximum $2\%$ error boundary.
* **Throughput Target Volume:** Assesses system behavior for downstream performance failures. If the inventory collection rate dips under threshold limits (e.g., $< 64.8$ total operations completed), the reporting matrix flags a `FAILED (Cascading)` state.
