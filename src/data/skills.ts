/** How each skill has been used, following the wording of the resume. */
export const levels = {
  work: { label: 'Professional application', note: 'Applied in my work at Tech Panda.' },
  tools: { label: 'Projects and general tools', note: 'Used in projects or as part of my general toolkit.' },
  practice: { label: 'Hands-on practice', note: 'Learned through hands-on practice, not production work.' },
  learning: { label: 'Currently developing', note: 'Something I am learning now.' },
} as const

export type Level = keyof typeof levels
export interface Skill {
  name: string
  level: Level
  role: string
  /** Names of skills it works alongside. */
  with: string[]
}
export interface Cluster {
  name: string
  skills: Skill[]
}

const s = (name: string, level: Level, role: string, ...w: string[]): Skill => ({ name, level, role, with: w })

export const clusters: Cluster[] = [
  {
    name: 'Programming',
    skills: [
      s('Python', 'work', 'Extracts, cleans and transforms operational data.', 'ETL', 'Data Validation', 'PySpark', 'Data Pipelines'),
      s('SQL', 'work', 'Queries, joins and shapes data into structured datasets.', 'PostgreSQL', 'Spark SQL', 'Data Transformation', 'Star Schema'),
      s('Java', 'work', 'The language of the centralized ERP application.', 'Spring Boot', 'Spring Security', 'REST APIs'),
      s('JavaScript', 'tools', 'Client-side and mobile application code.', 'Firebase', 'REST APIs'),
    ],
  },
  {
    name: 'Data Engineering',
    skills: [
      s('ETL', 'work', 'Moves data from source systems into structured datasets.', 'Python', 'Data Integration', 'Azure Data Factory'),
      s('ELT', 'work', 'Loads first, then transforms where the data lives.', 'SQL', 'Data Warehousing', 'Azure Databricks'),
      s('Data Pipelines', 'work', 'Connect every step from source to report.', 'Python', 'ETL', 'Azure Data Factory'),
      s('Data Integration', 'work', 'Brings seven branches into one centralized view.', 'ETL', 'Data Transformation'),
      s('Data Transformation', 'work', 'Standardizes fields so they mean the same thing everywhere.', 'SQL', 'Python', 'Data Validation'),
      s('Data Validation', 'work', 'Catches quality issues before they reach reporting.', 'Python', 'Data Transformation'),
    ],
  },
  {
    name: 'Backend',
    skills: [
      s('Spring Boot', 'work', 'Runs the modular backend of the ERP application.', 'Java', 'Spring Security', 'REST APIs', 'PostgreSQL'),
      s('Spring Security', 'work', 'Handles authentication and role-based access.', 'JWT', 'Spring Boot'),
      s('REST APIs', 'work', 'Connect client applications to backend services.', 'Spring Boot', 'JWT'),
      s('JWT', 'work', 'Carries a signed identity with each request.', 'Spring Security', 'REST APIs'),
      s('Docker', 'tools', 'Packages applications with their dependencies.', 'Spring Boot'),
    ],
  },
  {
    name: 'Big Data',
    skills: [
      s('Apache Spark', 'practice', 'Distributed processing for larger datasets.', 'PySpark', 'Azure Databricks', 'Partitioning'),
      s('PySpark', 'practice', 'Spark transformations written in Python.', 'Python', 'DataFrames', 'Azure Databricks'),
      s('Spark SQL', 'practice', 'SQL over distributed data.', 'SQL', 'DataFrames'),
      s('DataFrames', 'practice', 'The table-like structure Spark works on.', 'PySpark', 'Spark SQL'),
      s('Window Functions', 'practice', 'Compare a row with the rows around it.', 'Spark SQL', 'SQL'),
      s('Partitioning', 'practice', 'Splits data so work can run in parallel.', 'Apache Spark', 'Shuffling'),
      s('Shuffling', 'practice', 'Moves rows between partitions, and is worth avoiding.', 'Partitioning', 'Data Skew'),
      s('Data Skew', 'practice', 'When one partition holds far more than the rest.', 'Shuffling', 'Partitioning'),
    ],
  },
  {
    name: 'Cloud',
    skills: [
      s('Microsoft Azure', 'practice', 'The cloud platform I am building my practice on.', 'Azure Data Factory', 'Azure Databricks', 'Azure Data Lake Storage Gen2'),
      s('Azure Data Factory', 'practice', 'Orchestrates data movement between services.', 'Azure Data Lake Storage Gen2', 'Azure Databricks', 'ETL'),
      s('Azure Data Lake Storage Gen2', 'practice', 'Stores raw and refined data in layers.', 'Medallion Architecture', 'Azure Databricks'),
      s('Azure Databricks', 'practice', 'A managed Spark workspace for transformations.', 'PySpark', 'Apache Spark', 'Medallion Architecture'),
      s('Azure Blob Storage', 'practice', 'Object storage for files and extracts.', 'Azure Data Factory'),
      s('Azure Synapse Analytics', 'learning', 'Cloud data warehousing and analytics.', 'Data Warehousing', 'Azure SQL Database'),
      s('AWS EC2', 'tools', 'Virtual machines for hosting applications.', 'Docker'),
    ],
  },
  {
    name: 'Databases',
    skills: [
      s('PostgreSQL', 'work', 'The relational database behind the ERP application.', 'SQL', 'Spring Boot'),
      s('MySQL', 'tools', 'Relational database.', 'SQL'),
      s('Firebase', 'tools', 'NoSQL storage for CodeCatalyst.', 'JavaScript'),
      s('SQL Server', 'learning', 'Relational database in the Microsoft ecosystem.', 'SQL', 'Azure SQL Database'),
      s('Azure SQL Database', 'learning', 'A managed relational database.', 'SQL Server', 'Microsoft Azure'),
    ],
  },
  {
    name: 'Data Architecture',
    skills: [
      s('Medallion Architecture', 'practice', 'Refines data through bronze, silver and gold layers.', 'Azure Data Lake Storage Gen2', 'Azure Databricks'),
      s('Star Schema', 'practice', 'Facts at the center, dimensions around them.', 'Data Warehousing', 'OLAP', 'SQL'),
      s('SCD', 'practice', 'Slowly changing dimensions keep track of how records change.', 'Star Schema', 'Data Warehousing'),
      s('OLTP', 'practice', 'Systems built to record daily operations, such as an ERP.', 'PostgreSQL', 'OLAP'),
      s('OLAP', 'practice', 'Systems built to analyze what was recorded.', 'OLTP', 'Star Schema'),
      s('Data Warehousing', 'practice', 'Organizes history for analysis.', 'Star Schema', 'SCD'),
    ],
  },
]
