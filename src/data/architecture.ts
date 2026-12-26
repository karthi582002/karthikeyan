export const pipelineStages = [
  { label: 'Sources', title: 'A record is created in one of seven branches', body: 'ERP, CRM and Tally-related systems generate operational data independently. At this point the record follows the habits of the system that wrote it.' },
  { label: 'Ingestion', title: 'It is collected with everything else', body: 'The pipeline extracts records from each source, so all seven branches enter one shared process.' },
  { label: 'Cleaning', title: 'The rough edges come off', body: 'Errors and inconsistencies in the source record are cleaned before anything is built on top of it.' },
  { label: 'Transformation', title: 'Its fields take a shared meaning', body: 'Records are transformed and standardized, so a field follows the same definition in every branch.' },
  { label: 'Validation', title: 'It has to pass a check', body: 'Data is validated during processing, which catches quality issues before they reach a reporting dataset.' },
  { label: 'Central datasets', title: 'It joins the other branches', body: 'Branch-level data is integrated into one centralized view, which reduces fragmentation and improves consistency.' },
  { label: 'Analytics', title: 'It can be counted and compared', body: 'Analytics-ready datasets support reporting across the whole business instead of one branch at a time.' },
  { label: 'Insights', title: 'It helps someone decide', body: 'Reports turn the combined records into business insights that support decision-making.' },
]

export const medallion = [
  {
    name: 'Bronze', summary: 'Raw source data',
    purpose: 'Keep an untouched copy of what each source sent.',
    characteristics: 'Mixed formats, duplicates and gaps are all still there.',
    transformations: 'Almost none. Load details may be added, values are not changed.',
    concepts: 'Ingestion, schema on read, history kept for reprocessing.',
  },
  {
    name: 'Silver', summary: 'Cleaned, standardized and validated data',
    purpose: 'Give every record one consistent shape.',
    characteristics: 'Typed columns, agreed definitions, one row per real event.',
    transformations: 'Remove duplicates, fix types, standardize values, apply quality checks.',
    concepts: 'Data validation, joins, window functions, slowly changing dimensions.',
  },
  {
    name: 'Gold', summary: 'Business-ready, analytics-oriented data',
    purpose: 'Answer business questions directly.',
    characteristics: 'Modeled around facts and dimensions, ready for reports.',
    transformations: 'Aggregate, join and model for a specific use.',
    concepts: 'Star schema, data warehousing, OLAP.',
  },
]

export const backendLayers = [
  { name: 'Client application', body: 'Where people work: registration, counselling and enrollment screens.', handles: 'User actions' },
  { name: 'REST API gateway', body: 'One consistent way in. Every client speaks to the backend through the same REST endpoints.', handles: 'API communication' },
  { name: 'Spring Boot', body: 'A modular application that receives each request and hands it to the right module.', handles: 'Modular architecture' },
  { name: 'Spring Security and JWT', body: 'A signed token says who is asking. Role-based access for more than eight user roles decides what they may do.', handles: 'Authentication and authorization' },
  { name: 'Service layer', body: 'Business rules live here, along with the isolation that keeps each branch to its own records.', handles: 'Business logic and branch isolation' },
  { name: 'Repository layer', body: 'The only layer that talks to the database, so queries stay in one place.', handles: 'Database operations' },
  { name: 'PostgreSQL', body: 'The relational database designed for the student lifecycle, from registration to enrollment.', handles: 'Persistent storage' },
]
