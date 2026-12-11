import { BLOOM_LEVELS } from '@/types';
import type { KnowledgeLevelCode, PartLabel } from '@/types';

export interface GeneratedQuestionResult {
  text: string;
  marks: 3 | 6;
  knowledgeLevel: KnowledgeLevelCode;
  co: string;
  answerOutline: string;
}

export interface PartQuestionsResult {
  partLabel: PartLabel;
  threeMarkQuestions: GeneratedQuestionResult[];
  sixMarkQuestions: GeneratedQuestionResult[];
}

/**
 * Clean text of formatting artifacts, headers, footers, page numbers, and meta-text.
 */
export function cleanAcademicText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\b(?:Page\s*\d+\s*of\s*\d+|\d+\s*\|\s*Department of [^.]+MCA|\(?[0-9]+\s*Hours\)?)\b/gi, '')
    .replace(/\bPart\s*[A-D]\s*:\s*/gi, '')
    .replace(/\bTopics\s*Section\s*[A-D]\b/gi, '')
    .replace(/\bKey conceptual topics and principles for Part [A-D] of Module \d+\.?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Clean generated question text to ensure university examination standards.
 */
export function sanitizeQuestionText(text: string): string {
  if (!text) return '';
  let cleaned = text.trim();

  // Remove leading numbers or bullets like "1.", "Q1:", "(a)"
  cleaned = cleaned.replace(/^(?:Q\d+[:.]?|\d+[\).:-]|\([a-z0-9]+\))\s*/i, '');

  // Remove meta phrases
  cleaned = cleaned.replace(/\s*in Part [A-D]\b[:.]?/gi, '');
  cleaned = cleaned.replace(/\s*in this section\b[:.]?/gi, '');
  cleaned = cleaned.replace(/\s*as described in the syllabus\b[:.]?/gi, '');
  cleaned = cleaned.replace(/\s*principles principles\b/gi, ' principles');
  cleaned = cleaned.replace(/\s*applications applications\b/gi, ' applications');

  // Strip trailing colon or semicolon
  cleaned = cleaned.replace(/[:;]\s*$/, '.');

  // Ensure trailing punctuation
  if (!/[.?!]$/.test(cleaned)) {
    cleaned += '.';
  }

  // Capitalize first character
  cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

  return cleaned;
}

// ============================================================================
// CURATED UNIVERSITY REPOSITORIES FOR KNOWN COURSES
// ============================================================================

const IOT_QUESTIONS_REPO: Record<number, Record<PartLabel, { threeMark: Array<{ text: string; kl: KnowledgeLevelCode; rubric: string }>; sixMark: Array<{ text: string; kl: KnowledgeLevelCode; rubric: string }> }>> = {
  1: {
    A: {
      threeMark: [
        { text: 'How is resource optimization achieved in resource-constrained IoT environments?', kl: 'K1', rubric: 'Concept of resource constraints: 1 Mark, Optimization techniques (duty cycling, compression): 2 Marks' },
        { text: 'State the primary advantages of semantic web technologies in managing IoT data.', kl: 'K2', rubric: 'Definition of semantic web: 1 Mark, Advantages (interoperability, standardized querying): 2 Marks' },
        { text: 'Define the architectural layers of a standard Internet of Things (IoT) ecosystem.', kl: 'K1', rubric: 'Identification of 3 core layers (Perception, Network, Application): 3 Marks' },
      ],
      sixMark: [
        { text: 'Explain how IoT is applied to improve intelligent traffic management systems, detailing sensor deployment, data transmission, and control decisions.', kl: 'K2', rubric: 'Sensor deployment: 2 Marks, Communication & cloud analytics: 2 Marks, Traffic control decisions & diagram: 2 Marks' },
        { text: 'Compare Service-Oriented Architecture (SOA) and API-oriented architecture for IoT systems with suitable structural diagrams.', kl: 'K4', rubric: 'SOA architecture & characteristics: 2 Marks, API-oriented architecture: 2 Marks, Comparative analysis table: 2 Marks' },
        { text: 'Describe the key building blocks and design principles of modern enterprise IoT architectures.', kl: 'K2', rubric: 'Building blocks description: 3 Marks, Design principles & scalability considerations: 3 Marks' },
      ],
    },
    B: {
      threeMark: [
        { text: 'What is the role of cloud computing platforms in large-scale IoT data analytics?', kl: 'K1', rubric: 'Role in centralized storage: 1.5 Marks, Big data analytics and scalability: 1.5 Marks' },
        { text: 'Define resource abstraction in IoT architectures and explain its importance.', kl: 'K2', rubric: 'Definition of resource abstraction: 1.5 Marks, Significance in hiding heterogeneous hardware details: 1.5 Marks' },
        { text: 'What is meant by an open-source semantic web infrastructure for IoT?', kl: 'K1', rubric: 'Core concept: 1.5 Marks, Open standards for ontology and linked data: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Describe the architecture of an open-source semantic web infrastructure for managing IoT resources in cloud applications.', kl: 'K2', rubric: 'Architecture schematic: 2 Marks, Resource ontology & metadata management: 2 Marks, Query processing & cloud integration: 2 Marks' },
        { text: 'Explain the mechanisms for cloud-based device registration and automated discovery of heterogeneous IoT sensors.', kl: 'K3', rubric: 'Registration protocol flow: 2 Marks, Discovery mechanisms (mDNS/UPnP/CoRE): 2 Marks, Practical implementation considerations: 2 Marks' },
        { text: 'Discuss how semantic annotations enable seamless integration between physical IoT sensors and cloud-hosted enterprise services.', kl: 'K3', rubric: 'Semantic annotation models (SSN/SOSA): 3 Marks, Integration workflow & query execution: 3 Marks' },
      ],
    },
    C: {
      threeMark: [
        { text: 'List three techniques used for energy and bandwidth optimization in wireless IoT networks.', kl: 'K1', rubric: 'Listing 3 valid techniques with brief explanation: 3 Marks (1 Mark each)' },
        { text: 'Explain how ontology is utilized to represent heterogeneous IoT resources.', kl: 'K2', rubric: 'Definition of ontology: 1 Mark, Representation of sensor properties and capabilities: 2 Marks' },
        { text: 'What is data decimation, and how does it reduce bandwidth consumption in IoT telemetry?', kl: 'K2', rubric: 'Definition of decimation: 1.5 Marks, Bandwidth reduction mechanism: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Discuss the resource provisioning strategies used to handle dynamic workloads in cloud-connected IoT systems.', kl: 'K3', rubric: 'Dynamic workload characteristics: 2 Marks, Autoscaling & provisioning algorithms: 2 Marks, SLA management & evaluation: 2 Marks' },
        { text: 'Analyze the trade-offs between centralized cloud analytics and decentralized edge analytics in IoT applications.', kl: 'K4', rubric: 'Cloud analytics pros/cons: 2 Marks, Edge analytics pros/cons: 2 Marks, Comparative trade-off matrix: 2 Marks' },
        { text: 'Explain the resource allocation framework for multi-tenant IoT cloud platforms, focusing on fairness and isolation.', kl: 'K4', rubric: 'Multi-tenancy challenges: 2 Marks, Resource isolation mechanisms: 2 Marks, Fairness scheduling algorithms: 2 Marks' },
      ],
    },
    D: {
      threeMark: [
        { text: 'Define REST in the context of IoT device-to-cloud web services.', kl: 'K1', rubric: 'REST definition (Stateless, Uniform interface): 1.5 Marks, Use of HTTP methods (GET, POST, PUT, DELETE): 1.5 Marks' },
        { text: 'What is meant by Device/Cloud collaboration in intelligent IoT systems?', kl: 'K2', rubric: 'Definition of collaborative computing: 1.5 Marks, Example scenario: 1.5 Marks' },
        { text: 'State two limitations of standard HTTP when applied to severely constrained IoT devices.', kl: 'K1', rubric: 'High header overhead: 1.5 Marks, Synchronous request-response nature: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Detail the Device/Cloud collaboration framework for distributed intelligence with a neat architecture diagram.', kl: 'K2', rubric: 'Collaboration architecture diagram: 2 Marks, Functional partitioning between device and cloud: 2 Marks, Data exchange protocols: 2 Marks' },
        { text: 'Explain how machine learning inference is collaboratively partitioned between constrained edge devices and cloud backends.', kl: 'K4', rubric: 'Edge preprocessing & early exit models: 2 Marks, Deep model execution in cloud: 2 Marks, Latency vs accuracy trade-off analysis: 2 Marks' },
        { text: 'Compare synchronous RESTful APIs with asynchronous event-driven messaging for device-to-cloud telemetry.', kl: 'K4', rubric: 'RESTful communication analysis: 2 Marks, Asynchronous messaging (MQTT/AMQP): 2 Marks, Performance and battery impact comparison: 2 Marks' },
      ],
    },
  },
  2: {
    A: {
      threeMark: [
        { text: 'State the primary advantages of Fog Computing over traditional Cloud Computing.', kl: 'K1', rubric: 'Reduced latency: 1 Mark, Bandwidth conservation: 1 Mark, Enhanced local privacy/reliability: 1 Mark' },
        { text: 'Define edge latency and explain how fog nodes reduce response times for time-critical IoT services.', kl: 'K2', rubric: 'Definition of edge latency: 1.5 Marks, Fog node proximity explanation: 1.5 Marks' },
        { text: 'Identify the functional boundaries separating Edge, Fog, and Cloud computing layers.', kl: 'K2', rubric: 'Characteristics and boundaries of each layer: 3 Marks (1 Mark each)' },
      ],
      sixMark: [
        { text: 'Explain the hierarchical architecture of Fog Computing with a neat schematic diagram, highlighting each functional tier.', kl: 'K2', rubric: 'Hierarchical diagram: 2 Marks, Functional roles of Edge, Fog nodes, and Cloud: 2 Marks, Inter-tier communication flows: 2 Marks' },
        { text: 'Discuss real-time smart healthcare monitoring as an application of Fog Computing, detailing data routing and alert triggers.', kl: 'K3', rubric: 'Healthcare scenario description: 2 Marks, Fog-level emergency detection: 2 Marks, Cloud-level historical records & HIPAA compliance: 2 Marks' },
        { text: 'Analyze the architectural trade-offs involved in offloading computation from IoT sensors to intermediate fog nodes.', kl: 'K4', rubric: 'Offloading decision parameters (energy, latency, throughput): 3 Marks, Optimization models and failure handling: 3 Marks' },
      ],
    },
    B: {
      threeMark: [
        { text: 'What are the primary computational and storage constraints of IoT edge devices?', kl: 'K1', rubric: 'Processing power and RAM limitations: 1.5 Marks, Battery and flash storage constraints: 1.5 Marks' },
        { text: 'Explain the role of fog brokers in workload offloading among edge nodes.', kl: 'K2', rubric: 'Role in resource discovery: 1.5 Marks, Dynamic task dispatching: 1.5 Marks' },
        { text: 'Define node virtualization in Fog Computing and state one advantage.', kl: 'K1', rubric: 'Definition of lightweight containerization/virtualization: 2 Marks, Advantage (isolation): 1 Mark' },
      ],
      sixMark: [
        { text: 'Describe the resource orchestration and scheduling algorithms employed across heterogeneous fog nodes.', kl: 'K3', rubric: 'Orchestration architecture: 2 Marks, Task scheduling algorithms (deadline/energy aware): 2 Marks, Dynamic workload balancing: 2 Marks' },
        { text: 'Analyze how Quality of Service (QoS) guarantees are maintained in fog-assisted IoT networks during peak traffic.', kl: 'K4', rubric: 'QoS parameters (latency, jitter, packet delivery): 2 Marks, Traffic prioritization and admission control: 2 Marks, Graceful degradation strategies: 2 Marks' },
        { text: 'Discuss containerization techniques (e.g. Docker, WebAssembly) for deploying microservices on resource-constrained fog gateways.', kl: 'K3', rubric: 'Container overhead vs VM: 2 Marks, Gateway deployment workflow: 2 Marks, Orchestration with K3s/microK8s: 2 Marks' },
      ],
    },
    C: {
      threeMark: [
        { text: 'Define NesC. How does it support component-based programming in embedded IoT systems?', kl: 'K1', rubric: 'Definition of NesC as dialect of C: 1.5 Marks, Component-based encapsulation and static wiring: 1.5 Marks' },
        { text: 'Explain the difference between interfaces and components in the NesC programming model.', kl: 'K2', rubric: 'Interface definition (bidirectional command/event): 1.5 Marks, Component definition (configurations/modules): 1.5 Marks' },
        { text: 'What is static wiring in NesC, and why is dynamic memory allocation avoided in TinyOS?', kl: 'K2', rubric: 'Static wiring explanation: 1.5 Marks, Prevention of heap fragmentation: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Explain TinyOS programming concepts and describe the structure of a NesC application with a suitable example.', kl: 'K2', rubric: 'TinyOS design philosophy: 2 Marks, NesC module, configuration, and interfaces: 2 Marks, Code example (e.g. Blink app): 2 Marks' },
        { text: 'Describe how hardware abstraction is implemented in TinyOS through Hardware Presentation and Interface layers.', kl: 'K3', rubric: 'Three-tier Hardware Abstraction Architecture (HAA): 2 Marks, HPL, HAL, and HIL functional roles: 2 Marks, Portability benefits across microcontrollers: 2 Marks' },
        { text: 'Illustrate the compile-time verification and optimization features provided by the NesC compiler for sensor networks.', kl: 'K4', rubric: 'Data race detection at compile time: 2 Marks, Inlining and dead code elimination: 2 Marks, Footprint optimization for RAM/ROM: 2 Marks' },
      ],
    },
    D: {
      threeMark: [
        { text: 'How does split-phase operation enable non-blocking I/O in TinyOS?', kl: 'K2', rubric: 'Command invocation and immediate return: 1.5 Marks, Asynchronous completion event notification: 1.5 Marks' },
        { text: 'Differentiate between asynchronous events and deferred tasks in TinyOS.', kl: 'K2', rubric: 'Asynchronous events (hardware interrupts, preemptive): 1.5 Marks, Tasks (FIFO scheduled, run-to-completion): 1.5 Marks' },
        { text: 'Why are tasks in TinyOS not allowed to block or execute long computation loops?', kl: 'K2', rubric: 'Single-thread scheduler starvation: 1.5 Marks, Impact on responsiveness to incoming sensor events: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Discuss how TinyOS handles concurrency, explaining the interplay between task scheduling and hardware interrupt events.', kl: 'K3', rubric: 'TinyOS concurrency model: 2 Marks, Event handlers vs FIFO task queue: 2 Marks, Execution timeline diagram: 2 Marks' },
        { text: 'Analyze race conditions in TinyOS applications and describe how atomic statements are used to enforce concurrency safety.', kl: 'K4', rubric: 'Origin of race conditions between events and tasks: 2 Marks, atomic keyword semantics and interrupt masking: 2 Marks, Best practices to avoid long atomic sections: 2 Marks' },
        { text: 'Explain the power management mechanisms in TinyOS, detailing how low-power listening (LPL) and sleep modes are coordinated.', kl: 'K3', rubric: 'Microcontroller sleep states: 2 Marks, Low-Power Listening (LPL) duty cycling: 2 Marks, Energy savings evaluation: 2 Marks' },
      ],
    },
  },
  3: {
    A: {
      threeMark: [
        { text: 'Define stream processing in IoT. How does it fundamentally differ from batch processing?', kl: 'K1', rubric: 'Definition of continuous stream processing: 1.5 Marks, Distinction from bounded batch jobs: 1.5 Marks' },
        { text: 'What is an out-of-order event, and why does it occur in distributed IoT networks?', kl: 'K2', rubric: 'Definition of out-of-order arrivals: 1.5 Marks, Causes (network jitter, route changes, device clock skew): 1.5 Marks' },
        { text: 'Define event time versus processing time in IoT stream analysis.', kl: 'K1', rubric: 'Event time (timestamp at sensor creation): 1.5 Marks, Processing time (system clock at ingestion): 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Discuss the architectural foundations, current state-of-the-art, and future directions of stream processing in IoT ecosystems.', kl: 'K2', rubric: 'Foundational concepts (unbounded data, DAG processing): 2 Marks, State-of-the-art distributed engines: 2 Marks, Future directions (edge stream processing, AI pipelines): 2 Marks' },
        { text: 'Compare Apache Flink and Apache Spark Streaming for real-time IoT telemetry processing with respect to latency and throughput.', kl: 'K4', rubric: 'Flink native streaming vs Spark micro-batching: 2 Marks, Latency and throughput benchmarks: 2 Marks, State handling and exactly-once semantics comparison: 2 Marks' },
        { text: 'Explain the challenges of processing unbounded sensor streams in real-time and discuss the mechanisms used to handle high velocity data.', kl: 'K3', rubric: 'Challenges (velocity, order, volume): 2 Marks, Buffering and backpressure mechanisms: 2 Marks, Scalable distributed ingestion architectures: 2 Marks' },
      ],
    },
    B: {
      threeMark: [
        { text: 'What is the role of message brokers in distributed IoT streaming frameworks?', kl: 'K1', rubric: 'Decoupling producers and consumers: 1.5 Marks, Telemetry buffering and persistence: 1.5 Marks' },
        { text: 'Explain the concept of backpressure in streaming data pipelines.', kl: 'K2', rubric: 'Definition of backpressure: 1.5 Marks, Flow control mechanisms to prevent buffer overflow: 1.5 Marks' },
        { text: 'What is a Directed Acyclic Graph (DAG) in distributed stream processing frameworks?', kl: 'K1', rubric: 'DAG definition: 1.5 Marks, Representation of data sources, transformation operators, and sinks: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Describe a scalable framework for distributed data analysis in IoT, explaining ingestion, streaming analytics, and visualization layers.', kl: 'K2', rubric: 'Three-layer architecture diagram: 2 Marks, Ingestion & distributed messaging: 2 Marks, Real-time analytics and persistence sinks: 2 Marks' },
        { text: 'Explain how distributed stream processors ensure fault tolerance using distributed snapshotting and checkpointing mechanisms.', kl: 'K3', rubric: 'Asynchronous barrier snapshotting (Chandy-Lamport): 2 Marks, Checkpoint creation and state persistence: 2 Marks, State recovery upon worker node failure: 2 Marks' },
        { text: 'Analyze partitioning strategies for distributing streaming sensor data across cluster nodes to avoid data skew.', kl: 'K4', rubric: 'Hash partitioning, key-based, and round-robin: 2 Marks, Data skew implications on hot-spot nodes: 2 Marks, Dynamic re-partitioning solutions: 2 Marks' },
      ],
    },
    C: {
      threeMark: [
        { text: 'Define Complex Event Processing (CEP) and give one industrial use case.', kl: 'K1', rubric: 'Definition of CEP: 1.5 Marks, Real-world use case (fraud detection/predictive maintenance): 1.5 Marks' },
        { text: 'What are event pattern detection rules in a CEP engine?', kl: 'K2', rubric: 'Definition of event pattern rules: 1.5 Marks, Temporal correlation across multiple streams: 1.5 Marks' },
        { text: 'Differentiate between simple events and complex derived events in an IoT system.', kl: 'K2', rubric: 'Simple event (raw sensor reading): 1.5 Marks, Complex event (pattern over time, e.g. fire hazard): 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Discuss the complete event life cycle in a Complex Event Processing (CEP) engine with an illustrative block diagram.', kl: 'K2', rubric: 'Event lifecycle diagram: 2 Marks, Event filtering, correlation, and pattern matching: 2 Marks, Action triggering and output dissemination: 2 Marks' },
        { text: 'Explain the design and execution of temporal and spatial pattern matching rules in a CEP engine for predictive maintenance.', kl: 'K3', rubric: 'Rule syntax and specification: 2 Marks, Sliding time windows and spatial conditions: 2 Marks, Failure prediction workflow and alert dispatch: 2 Marks' },
        { text: 'Compare rule-based CEP engines with streaming machine learning models for anomaly detection in smart city infrastructure.', kl: 'K4', rubric: 'Rule-based CEP strengths and limitations: 2 Marks, Machine learning streaming inference: 2 Marks, Hybrid architecture recommendation: 2 Marks' },
      ],
    },
    D: {
      threeMark: [
        { text: 'Define anomaly detection in the context of continuous IoT sensor streams.', kl: 'K1', rubric: 'Definition of anomaly detection: 1.5 Marks, Identification of outliers in telemetry: 1.5 Marks' },
        { text: 'Explain “state management” in real-time stream processing systems.', kl: 'K2', rubric: 'Concept of maintaining operator state across events: 1.5 Marks, Memory vs disk-backed state stores: 1.5 Marks' },
        { text: 'Differentiate between tumbling windows and sliding windows with a simple example.', kl: 'K2', rubric: 'Tumbling window (non-overlapping fixed intervals): 1.5 Marks, Sliding window (overlapping interval with slide stride): 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Describe how windowing operations (tumbling, sliding, and session windows) help manage streaming data with concrete examples.', kl: 'K3', rubric: 'Tumbling window definition & example: 2 Marks, Sliding window definition & example: 2 Marks, Session window definition & example: 2 Marks' },
        { text: 'Explain the statistical and machine learning methods used for online anomaly detection in high-frequency sensor streams.', kl: 'K4', rubric: 'Statistical methods (Z-score, moving averages): 2 Marks, ML approaches (Isolation Forests, autoencoders): 2 Marks, Online updating and false alarm mitigation: 2 Marks' },
        { text: 'Discuss stateful stream processing and explain how RocksDB is used as an embedded state backend in stream processing engines.', kl: 'K3', rubric: 'Stateful processing requirements: 2 Marks, RocksDB LSM-tree architecture: 2 Marks, State checkpointing and memory management: 2 Marks' },
      ],
    },
  },
  4: {
    A: {
      threeMark: [
        { text: 'Define IoT security threat. Give one practical example.', kl: 'K1', rubric: 'Definition of security threat: 1.5 Marks, Concrete example (e.g., Mirai botnet, rogue gateway): 1.5 Marks' },
        { text: 'List three security vulnerabilities present at the IoT perception (sensor) layer.', kl: 'K1', rubric: 'Physical tampering, eavesdropping, sensor spoofing: 3 Marks (1 Mark each)' },
        { text: 'What is a replay attack in IoT communication, and how can it be prevented?', kl: 'K2', rubric: 'Replay attack mechanism: 1.5 Marks, Prevention via nonces/timestamps: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Discuss the major security and privacy challenges across the perception, transport, and application layers of IoT.', kl: 'K2', rubric: 'Perception layer vulnerabilities & attacks: 2 Marks, Transport layer attacks: 2 Marks, Application/cloud layer privacy issues & solutions: 2 Marks' },
        { text: 'Explain how Denial of Service (DoS) attacks target constrained IoT devices and evaluate mitigation strategies.', kl: 'K4', rubric: 'DoS attack mechanisms (battery exhaustion, packet flooding): 2 Marks, Impact on wireless mesh networks: 2 Marks, Rate limiting and anomaly detection mitigations: 2 Marks' },
        { text: 'Describe privacy-preserving data collection techniques for IoT telemetry, focusing on differential privacy and homomorphic encryption.', kl: 'K3', rubric: 'Privacy risks in sensor telemetry: 2 Marks, Differential privacy mechanisms: 2 Marks, Lightweight encryption for privacy preservation: 2 Marks' },
      ],
    },
    B: {
      threeMark: [
        { text: 'What are the primary factors that degrade reliability in wireless IoT sensor networks?', kl: 'K1', rubric: 'Wireless interference, node failure, packet loss: 3 Marks (1 Mark each)' },
        { text: 'Define data consistency and explain why it is difficult to maintain in lossy IoT environments.', kl: 'K2', rubric: 'Definition of data consistency: 1.5 Marks, Impact of intermittent network disconnection: 1.5 Marks' },
        { text: 'What is eventual consistency, and when is it suitable for IoT systems?', kl: 'K2', rubric: 'Definition of eventual consistency: 1.5 Marks, Suitable application context: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Explain how data consistency affects reliability and system robustness in mission-critical IoT deployments.', kl: 'K4', rubric: 'Data consistency models (strong vs eventual): 2 Marks, System failure modes caused by stale data: 2 Marks, Architectural solutions for robust consensus: 2 Marks' },
        { text: 'Describe fault-tolerant routing and redundant network topologies used to improve reliability in industrial IoT networks.', kl: 'K3', rubric: 'Multi-path routing and mesh topologies: 2 Marks, Keep-alive heartbeats and dynamic route failover: 2 Marks, Reliability metric evaluation (MTBF, packet delivery ratio): 2 Marks' },
        { text: 'Discuss end-to-end data integrity verification mechanisms for sensor readings transmitted over untrusted communication channels.', kl: 'K3', rubric: 'Integrity threats in transit: 2 Marks, Cryptographic hash functions and HMAC: 2 Marks, Digital signatures and timestamp validation: 2 Marks' },
      ],
    },
    C: {
      threeMark: [
        { text: 'What is TinyTO, and why was it developed for constrained IoT environments?', kl: 'K1', rubric: 'TinyTO definition: 1.5 Marks, Purpose: lightweight mutual two-way authentication: 1.5 Marks' },
        { text: 'Explain the principle of mutual two-way authentication in wireless sensor nodes.', kl: 'K2', rubric: 'Server authenticates client and client authenticates server: 1.5 Marks, Security benefit against man-in-the-middle attacks: 1.5 Marks' },
        { text: 'Why is standard TLS/SSL unsuitable for 8-bit or 16-bit microcontrollers in IoT?', kl: 'K2', rubric: 'Heavy certificate exchange and handshake overhead: 1.5 Marks, Insufficient RAM for large cryptographic buffers: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Explain the working steps and protocol exchange of TinyTO for mutual authentication in constrained devices.', kl: 'K3', rubric: 'Initial setup & key derivation: 2 Marks, Protocol message sequence & challenges: 2 Marks, Verification steps and session key establishment: 2 Marks' },
        { text: 'Compare TinyTO with standard DTLS handshake protocols in terms of message overhead, memory footprint, and computational cost.', kl: 'K4', rubric: 'Message exchange round-trips comparison: 2 Marks, RAM and flash memory consumption: 2 Marks, Battery endurance and computational efficiency: 2 Marks' },
        { text: 'Describe identity management and key distribution schemes for massive IoT deployments utilizing lightweight authentication protocols.', kl: 'K3', rubric: 'Identity management challenges in massive IoT: 2 Marks, Pre-shared keys vs lightweight PKI: 2 Marks, Revocation and key refreshing mechanisms: 2 Marks' },
      ],
    },
    D: {
      threeMark: [
        { text: 'What are IoT security solutions for protecting code on physically accessible sensor nodes?', kl: 'K1', rubric: 'Hardware secure enclaves (TPM/TrustZone), code obfuscation, tamper-proofing: 3 Marks' },
        { text: 'Define code obfuscation and explain how it prevents reverse engineering of embedded firmware.', kl: 'K2', rubric: 'Definition of code obfuscation: 1.5 Marks, Renaming/control flow flattening to obstruct decompilation: 1.5 Marks' },
        { text: 'What is software diversification in the context of preventing large-scale IoT botnet infections?', kl: 'K2', rubric: 'Generating unique binary variants across devices: 1.5 Marks, Neutralizing identical exploit payloads: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Discuss how Lightweight Cryptography (LWC) supports resource-constrained devices, contrasting it with traditional RSA and AES.', kl: 'K2', rubric: 'LWC design criteria (gate count, low cycles): 2 Marks, Comparison with standard AES and RSA: 2 Marks, Prominent NIST LWC ciphers (e.g. Ascon): 2 Marks' },
        { text: 'Explain the concepts of software diversification and binary randomization as defense mechanisms against zero-day exploits in IoT.', kl: 'K4', rubric: 'Monoculture vulnerability in identical devices: 2 Marks, Diversification techniques (ASLR, instruction randomization): 2 Marks, Implementation challenges and effectiveness evaluation: 2 Marks' },
        { text: 'Describe physical security countermeasures for IoT nodes, including Physical Unclonable Functions (PUF) and secure boot mechanisms.', kl: 'K3', rubric: 'Physical attack vectors (side-channel, bus sniffing): 2 Marks, PUF operating principles for silicon fingerprinting: 2 Marks, Cryptographically validated secure boot chain: 2 Marks' },
      ],
    },
  },
  5: {
    A: {
      threeMark: [
        { text: 'List the essential hardware components required to set up a Raspberry Pi IoT gateway.', kl: 'K1', rubric: 'Raspberry Pi board, MicroSD with OS, Power supply, Network interface, Sensors/GPIO: 3 Marks' },
        { text: 'Explain the role of General Purpose Input/Output (GPIO) pins on the Raspberry Pi.', kl: 'K2', rubric: 'Direct digital interface for sensors and actuators: 1.5 Marks, Software configuration as input or output: 1.5 Marks' },
        { text: 'What is the purpose of preparing a headless Raspberry Pi configuration for IoT applications?', kl: 'K1', rubric: 'Definition of headless setup (no monitor/keyboard): 1.5 Marks, Remote access via SSH/VNC for deployed nodes: 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Describe the step-by-step procedure for preparing and configuring a Raspberry Pi operating environment for an IoT monitoring system.', kl: 'K2', rubric: 'OS installation and headless network configuration: 2 Marks, GPIO library setup and permission management: 2 Marks, Security hardening (SSH keys, firewall, service creation): 2 Marks' },
        { text: 'Explain how to interface digital and analog sensors with the Raspberry Pi using an Analog-to-Digital Converter (e.g. MCP3008).', kl: 'K3', rubric: 'SPI communication protocol on Raspberry Pi: 2 Marks, MCP3008 circuit connection schematic: 2 Marks, Python programming code for analog data sampling: 2 Marks' },
        { text: 'Discuss power management, thermal throttling, and watchdog timers for ensuring high uptime in Raspberry Pi field gateways.', kl: 'K3', rubric: 'Power consumption profiles and sleep triggers: 2 Marks, Thermal dissipation and throttling effects: 2 Marks, Hardware watchdog timer configuration: 2 Marks' },
      ],
    },
    B: {
      threeMark: [
        { text: 'Define external representation of sensor values and explain why it is required for telemetry.', kl: 'K1', rubric: 'Definition of external representation (engineering units, JSON/XML): 1.5 Marks, Human and application readability: 1.5 Marks' },
        { text: 'Differentiate between internal (raw digital) and external representation of sensor values with an example.', kl: 'K2', rubric: 'Internal representation (10-bit raw ADC integer): 1.5 Marks, External representation (e.g. 25.4 °C in JSON): 1.5 Marks' },
        { text: 'What is sensor calibration, and how does it map raw electrical signals to physical units?', kl: 'K2', rubric: 'Definition of calibration: 1.5 Marks, Mathematical scaling function (linear/polynomial): 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Explain interoperability issues among heterogeneous sensors and discuss how standardized data representation formats resolve them.', kl: 'K3', rubric: 'Heterogeneity in units, resolutions, and protocols: 2 Marks, Standard formats (SenML, OGC SensorThings API): 2 Marks, Parsing and transformation pipeline: 2 Marks' },
        { text: 'Describe the hardware interfacing, circuit schematic, and Python driver code for reading temperature and humidity from a DHT22 sensor.', kl: 'K3', rubric: 'DHT22 single-wire protocol explanation: 2 Marks, Circuit wiring diagram with pull-up resistor: 2 Marks, Python script handling checksum and value conversion: 2 Marks' },
        { text: 'Detail the serialization protocols (JSON, Protocol Buffers, CBOR) used for sensor data transmission, comparing payload size and parsing overhead.', kl: 'K4', rubric: 'JSON strengths and bandwidth overhead: 2 Marks, Protocol Buffers and CBOR binary compression: 2 Marks, Quantitative payload comparison: 2 Marks' },
      ],
    },
    C: {
      threeMark: [
        { text: 'What factors dictate the choice between time-series databases and relational databases for persisting IoT data?', kl: 'K2', rubric: 'High write throughput for time-stamped metrics: 1.5 Marks, Retention policies and aggregation queries: 1.5 Marks' },
        { text: 'Explain the function of an actuator in a closed-loop IoT control system.', kl: 'K2', rubric: 'Converting electrical control signals into physical action: 1.5 Marks, Completing the feedback loop: 1.5 Marks' },
        { text: 'Define Pulse Width Modulation (PWM) and give an example of its use with an IoT actuator.', kl: 'K1', rubric: 'PWM principle (varying duty cycle): 1.5 Marks, Actuator use case (DC motor speed / servo angle): 1.5 Marks' },
      ],
      sixMark: [
        { text: 'Detail the design and implementation of a closed-loop controller on Raspberry Pi that drives an actuator based on threshold sensor readings.', kl: 'K3', rubric: 'System block diagram (Sensor -> Controller -> Actuator): 2 Marks, Control logic (hysteresis/threshold loop): 2 Marks, Relay/motor driver interfacing and Python code: 2 Marks' },
        { text: 'Explain how edge data persistence and local caching ensure zero data loss during network disconnections in IoT nodes.', kl: 'K4', rubric: 'Local SQLite/RocksDB buffer implementation: 2 Marks, Store-and-forward synchronization mechanism: 2 Marks, Conflict resolution and deduplication on reconnect: 2 Marks' },
        { text: 'Describe the integration of an edge IoT controller with a cloud dashboard (e.g., Node-RED or Grafana) for real-time visualization and supervisory control.', kl: 'K3', rubric: 'Architecture of supervisory control: 2 Marks, Node-RED flow configuration: 2 Marks, Telemetry dashboard gauges and manual actuator override: 2 Marks' },
      ],
    },
    D: {
      threeMark: [
        { text: 'Define Clayster library and state its primary role in IoT development.', kl: 'K1', rubric: 'Definition of Clayster: 1.5 Marks, Application framework for sensor communication and device management: 1.5 Marks' },
        { text: 'State the key differences between MQTT and HTTP when transmitting telemetry from constrained devices.', kl: 'K2', rubric: 'Publish-subscribe vs request-response: 1.5 Marks, 2-byte header vs large HTTP headers: 1.5 Marks' },
        { text: 'Explain the purpose of Quality of Service (QoS) levels in MQTT protocol.', kl: 'K2', rubric: 'QoS 0 (At most once), QoS 1 (At least once), QoS 2 (Exactly once): 3 Marks' },
      ],
      sixMark: [
        { text: 'Describe the working of Advanced Message Queuing Protocol (AMQP) in IoT data transmission, explaining exchanges, bindings, and queues.', kl: 'K2', rubric: 'AMQP architecture diagram: 2 Marks, Functional roles of Exchanges, Bindings, and Queues: 2 Marks, Message routing types (direct, topic, fanout): 2 Marks' },
        { text: 'Compare MQTT, CoAP, and AMQP protocols for IoT messaging on the basis of transport layer, message size, QoS levels, and security.', kl: 'K4', rubric: 'Detailed comparison table covering 4 parameters: 4 Marks, Scenario-based recommendations: 2 Marks' },
        { text: 'Explain how the Clayster library facilitates interoperable hardware abstraction and security in IoT applications.', kl: 'K3', rubric: 'Clayster modular architecture: 2 Marks, Hardware communication providers: 2 Marks, Built-in cryptographic security features: 2 Marks' },
      ],
    },
  },
};

/**
 * Check if a course is IoT based on its name or code.
 */
export function isIotCourse(courseName: string, courseCode: string): boolean {
  const combined = `${courseName} ${courseCode}`.toLowerCase();
  return combined.includes('iot') || combined.includes('internet of things') || combined.includes('24sjmca281') || combined.includes('24sjmca205');
}

/**
 * Generate standard, authentic questions for a specific module and part.
 */
export function generateAcademicQuestionsForPart(params: {
  courseName: string;
  courseCode?: string;
  moduleNumber: number;
  moduleTitle: string;
  partLabel: PartLabel;
  partTitle: string;
  partTopics: string;
  co: string;
  threeMarkKLevels: KnowledgeLevelCode[];
  sixMarkKLevels: KnowledgeLevelCode[];
  referenceNotes?: string;
}): PartQuestionsResult {
  const {
    courseName,
    courseCode = '',
    moduleNumber,
    moduleTitle,
    partLabel,
    partTitle,
    partTopics,
    co,
    threeMarkKLevels,
    sixMarkKLevels,
    referenceNotes,
  } = params;

  // 1. Check if this is the IoT course (either by name or code) and no overriding reference notes
  if (!referenceNotes && isIotCourse(courseName, courseCode)) {
    const modRepo = IOT_QUESTIONS_REPO[moduleNumber];
    if (modRepo && modRepo[partLabel]) {
      const entry = modRepo[partLabel];

      const threeMarkQuestions = threeMarkKLevels.map((kl, idx) => {
        const item = entry.threeMark[idx % entry.threeMark.length];
        return {
          text: sanitizeQuestionText(item.text),
          marks: 3 as const,
          knowledgeLevel: kl || item.kl,
          co,
          answerOutline: item.rubric,
        };
      });

      const sixMarkQuestions = sixMarkKLevels.map((kl, idx) => {
        const item = entry.sixMark[idx % entry.sixMark.length];
        return {
          text: sanitizeQuestionText(item.text),
          marks: 6 as const,
          knowledgeLevel: kl || item.kl,
          co,
          answerOutline: item.rubric,
        };
      });

      return {
        partLabel,
        threeMarkQuestions,
        sixMarkQuestions,
      };
    }
  }

  // 2. High-precision NLP Synthesizer for arbitrary courses
  return synthesizeStandardQuestions({
    moduleNumber,
    moduleTitle,
    partLabel,
    partTitle,
    partTopics,
    co,
    threeMarkKLevels,
    sixMarkKLevels,
    referenceNotes,
  });
}

/**
 * Intelligent NLP Question Synthesizer for arbitrary engineering/MCA syllabus text.
 */
function synthesizeStandardQuestions(params: {
  moduleNumber: number;
  moduleTitle: string;
  partLabel: PartLabel;
  partTitle: string;
  partTopics: string;
  co: string;
  threeMarkKLevels: KnowledgeLevelCode[];
  sixMarkKLevels: KnowledgeLevelCode[];
  referenceNotes?: string;
}): PartQuestionsResult {
  const {
    moduleTitle,
    partLabel,
    partTitle,
    partTopics,
    co,
    threeMarkKLevels,
    sixMarkKLevels,
    referenceNotes,
  } = params;

  // Extract clean meaningful phrases from topics or titles, incorporating reference notes
  const notesText = referenceNotes ? cleanAcademicText(referenceNotes) : '';
  const cleanTopicsText = cleanAcademicText(`${partTitle}. ${partTopics}${notesText ? `. ${notesText}` : ''}`);
  const phrases = cleanTopicsText
    .split(/[,;•\n\t]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3 && !/^(and|or|the|in|for|of|with|to)\b/i.test(s));

  if (phrases.length === 0) {
    phrases.push(cleanAcademicText(partTitle) || 'core fundamental concepts');
  }

  // 3-Mark Templates (academic, direct, standard)
  const threeMarkTemplates = [
    (v: string, c: string) => `${v} the concept of ${c} and state its significance.`,
    (v: string, c: string) => `${v} how ${c} operates and highlight two key benefits.`,
    (v: string, c: string) => `${v} the core characteristics and limitations of ${c}.`,
    (v: string, c: string) => `${v} the practical role and importance of ${c}.`,
    (v: string, c: string) => `${v} the distinction between ${c} and standard alternatives.`,
  ];

  // 6-Mark Templates (descriptive, problem-solving, architectural)
  const sixMarkTemplates = [
    (v: string, c: string) => `${v} the architectural structure and working principle of ${c} with a neat diagram.`,
    (v: string, c: string) => `${v} ${c}, discussing the design trade-offs, performance efficiency, and practical applications.`,
    (v: string, c: string) => `${v} the step-by-step methodology and implementation workflow for ${c}.`,
    (v: string, c: string) => `${v} the challenges, optimization strategies, and evaluation criteria associated with ${c}.`,
    (v: string, c: string) => `${v} a comparative study of mechanisms used in ${c} with illustrative diagrams.`,
  ];

  const threeMarkQuestions = threeMarkKLevels.map((kl, idx) => {
    const concept = phrases[idx % phrases.length] || cleanAcademicText(partTitle) || 'core fundamental concepts';
    const verbList = BLOOM_LEVELS[kl]?.verbs || ['Define', 'State', 'Explain'];
    const verb = verbList[idx % verbList.length] || 'Explain';
    const tmpl = threeMarkTemplates[idx % threeMarkTemplates.length];
    const text = tmpl(verb, concept);

    return {
      text: sanitizeQuestionText(text),
      marks: 3 as const,
      knowledgeLevel: kl,
      co,
      answerOutline: `Definition/Overview of ${concept}: 1.5 Marks, Key characteristics & significance: 1.5 Marks`,
    };
  });

  const sixMarkQuestions = sixMarkKLevels.map((kl, idx) => {
    const concept = phrases[(idx + 1) % phrases.length] || phrases[0] || cleanAcademicText(moduleTitle);
    const verbList = BLOOM_LEVELS[kl]?.verbs || ['Describe', 'Analyze', 'Evaluate'];
    const verb = verbList[idx % verbList.length] || 'Describe';
    const tmpl = sixMarkTemplates[idx % sixMarkTemplates.length];
    const text = tmpl(verb, concept);

    return {
      text: sanitizeQuestionText(text),
      marks: 6 as const,
      knowledgeLevel: kl,
      co,
      answerOutline: `Detailed description/architecture of ${concept}: 2.5 Marks, Methodological breakdown & trade-offs: 2.5 Marks, Real-world context/diagram: 1 Mark`,
    };
  });

  return {
    partLabel,
    threeMarkQuestions,
    sixMarkQuestions,
  };
}
