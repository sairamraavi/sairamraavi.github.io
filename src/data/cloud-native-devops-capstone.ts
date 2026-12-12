import type { Post } from "./blog";

export const cloudNativeDevopsCapstonePost: Post = {
  slug: "cloud-native-devops-platform-aws-capstone",
  title: "Building a Cloud-Native DevOps Platform on AWS: My StreamingApp Capstone",
  category: "Capstone",
  description:
    "How our team took a five-service streaming application from local containers to a delivery platform on AWS with Terraform, Jenkins, Amazon EKS, Helm, monitoring and recovery controls.",
  publishedAt: "2026-12-12",
  tags: [
    "AWS",
    "Amazon EKS",
    "DevOps",
    "Jenkins",
    "Terraform",
    "Kubernetes",
  ],
  sections: [
    {
      heading: "A capstone about operating software, not just deploying it",
      paragraphs: [
        "This capstone began with a practical question: how do you take a working application and give it the delivery, security and operating boundaries expected of a cloud-native system? The answer was not one tool or one deployment command. It was a connected platform for building, releasing, observing and recovering a streaming application on AWS.",
        "The workload is StreamingApp: a React frontend with four Node.js services for authentication, video streaming, administration and real-time chat. My team containerized each service, provisioned the cloud foundation as code, released it through Jenkins and operated it with Kubernetes health controls, metrics, logs and alerts. The project repository preserves the implementation, runbooks and evidence behind this article.",
      ],
      code: "Developer push\n  -> GitHub webhook\n  -> Jenkins: test + quality gate + image build\n  -> Amazon ECR\n  -> Helm release on Amazon EKS\n  -> rollout and HTTP verification\n  -> metrics, logs, dashboards and alerts",
    },
    {
      heading: "The architecture: make the request path and delivery path visible",
      paragraphs: [
        "The architecture separates application traffic from delivery automation. Users reach an HTTPS Application Load Balancer, which sends traffic through Kubernetes ingress to workloads running on private EKS worker nodes. Application records live in MongoDB Atlas, while video media is stored in Amazon S3. Jenkins is an independent delivery component that builds images and deploys the same versioned artifacts through Helm.",
        "The diagram below is the architecture used for the capstone. It shows the complete delivery chain, VPC and EKS boundaries, autoscaling, storage, observability and security controls in one place.",
      ],
      image: {
        src: "/images/architecture/cloud-native-devops-capstone.png",
        alt: "StreamingApp AWS EKS capstone architecture showing GitHub, Jenkins, Terraform, Amazon EKS, ECR, monitoring, security, MongoDB Atlas and Amazon S3.",
        caption:
          "StreamingApp capstone architecture. Solid paths represent application traffic; dashed paths represent delivery automation; dotted paths represent monitoring and logging.",
      },
    },
    {
      heading: "Start locally: validate the system before adding cloud complexity",
      paragraphs: [
        "Cloud infrastructure should not be the first place where independent services meet. The platform starts with Docker Compose so that the frontend, APIs and database can be exercised as a complete system before EKS, DNS, certificates and workload identity enter the troubleshooting path.",
        "The goal of this stage is not simply to see running containers. It is to verify user registration, sign-in, protected routes, administrative authorization, video playback, persistence and chat behavior. A reliable release pipeline begins with a reliable application contract.",
      ],
      code: "git clone https://github.com/sairamraavi/CloudNativeDevopsPlatformAWS.git\ncd CloudNativeDevopsPlatformAWS\ngit switch feature/capstone-end-to-end\n\ncp StreamingApp/.env.example StreamingApp/.env\n# Set a private JWT_SECRET locally. Never commit it.\ndocker compose -f StreamingApp/docker-compose.yml config --quiet\ndocker compose -f StreamingApp/docker-compose.yml up -d --build\ndocker compose -f StreamingApp/docker-compose.yml ps",
    },
    {
      heading: "Provision infrastructure in layers, not as one disposable stack",
      paragraphs: [
        "Terraform provides the AWS foundation: VPC networking, subnets, routes, IAM, EKS, ECR and supporting resources. A critical design decision was separating durable resources from replaceable environment resources. Remote state, image repositories and media storage must survive a routine development teardown; development workloads and their load balancers can be recreated safely.",
        "This boundary reduces accidental data loss and makes environment rebuilds less risky. Before any plan or apply, the operator verifies the active AWS identity. That one small command prevents a surprisingly common and expensive error: changing the wrong account.",
      ],
      code: "export AWS_PROFILE=streamingapp\nexport AWS_REGION=ap-south-1\nexport AWS_DEFAULT_REGION=\"$AWS_REGION\"\n\naws sts get-caller-identity --profile \"$AWS_PROFILE\"\nterraform init\nterraform plan",
      bullets: [
        "Keep Terraform state in a protected remote backend with versioning and locking.",
        "Treat account identity, Region and target environment as pre-flight checks—not assumptions.",
        "Use separate variables and namespaces for development, staging and production.",
        "Review deletion scope before running terraform destroy or any teardown automation.",
      ],
    },
    {
      heading: "Deploy independent services with Helm on Amazon EKS",
      paragraphs: [
        "Kubernetes is valuable here because the application has independently deployable components. The frontend, auth, streaming, admin and chat services can be configured, scaled and observed separately while remaining part of one release. Helm provides a versioned deployment interface for Kubernetes manifests and environment values.",
        "The cluster uses an ingress layer behind the Application Load Balancer, services for internal discovery, health checks for workload readiness and Horizontal Pod Autoscalers for demand-driven replica changes. Success means more than a Helm command returning zero: Pods must become ready, the ingress must route correctly and the application journey must work for a real user.",
      ],
      code: "kubectl --context streamingapp-capstone-dev \\\n  -n streaming-app-dev get deployments,svc,ingress,hpa\n\nkubectl --context streamingapp-capstone-dev \\\n  -n streaming-app-dev rollout status deployment/frontend\n\nkubectl --context streamingapp-capstone-dev get nodes \\\n  -L topology.kubernetes.io/zone",
    },
    {
      heading: "CI/CD: build once, promote the same artifact",
      paragraphs: [
        "A GitHub push triggers Jenkins through a webhook. Jenkins checks out the code, runs tests and SonarQube analysis, builds the service images, publishes them to Amazon ECR and deploys the approved release through Helm. The important principle is artifact promotion: staging and production should use the same tested image digest, not a fresh rebuild from a similar commit.",
        "Immutable image references make the deployed version inspectable. If an operator needs to investigate a release, they can connect a Jenkins build, ECR image digest and running Kubernetes Pod to one traceable release record.",
      ],
      code: "kubectl get pods -n streaming-app-prod \\\n  -o jsonpath='{range .items[*]}{.metadata.name}{\"\\t\"}{.spec.containers[*].image}{\"\\n\"}{end}'\n\n# Compare the running image digest with the digest approved by the Jenkins build.",
      table: {
        headers: ["Pipeline stage", "Why it exists", "Evidence to retain"],
        rows: [
          ["Tests", "Catch application regressions before packaging.", "Test results and failing-case output."],
          ["Quality gate", "Enforce code-quality feedback before release.", "SonarQube gate result."],
          ["Image build", "Create reproducible deployable artifacts.", "Commit SHA, tag and image digest."],
          ["Helm deployment", "Apply the intended workload version and configuration.", "Release revision and values."],
          ["Verification", "Confirm the running platform serves the expected behavior.", "Rollout, HTTP and functional checks."],
        ],
      },
    },
    {
      heading: "Security: treat credentials and access as platform responsibilities",
      paragraphs: [
        "A container image should not contain cloud credentials, database passwords or application secrets. This platform uses AWS Secrets Manager with External Secrets to provide approved values to Kubernetes workloads. IAM roles constrain AWS access, while Kubernetes RBAC constrains in-cluster access.",
        "The practical pattern is simple: source code can define the name of a configuration value, but the secret value itself belongs outside Git. Each service should receive only the permissions and secrets required for its own job. This limits the impact of a compromised workload and makes environment separation enforceable.",
      ],
      bullets: [
        "Keep EKS worker nodes private and expose only the required ingress path.",
        "Use HTTPS certificates managed through ACM and terminate public traffic at the load balancer.",
        "Store application credentials in a managed secrets service, never in Git or Docker images.",
        "Assign narrowly scoped IAM roles to Jenkins and application workloads.",
        "Use distinct development, staging and production namespaces and deployment controls.",
      ],
    },
    {
      heading: "Observability: a deployment is only useful when it can be explained",
      paragraphs: [
        "Operations require evidence. The platform combines Kubernetes metrics, Prometheus collection, Grafana dashboards, Alertmanager notifications, Fluent Bit log forwarding and CloudWatch visibility. This makes it possible to distinguish a failed deployment, an unhealthy Pod, an overloaded node, an ingress problem and an application-level error.",
        "Alerts should be actionable. A notification without the affected service, environment, severity and operator context creates noise rather than operational confidence. The capstone includes tested alert delivery as well as dashboards for cluster and Jenkins signals.",
      ],
      code: "# Prometheus: 1 means the Jenkins scrape target was reachable\nup{job=\"jenkins\"}\n\n# Kubernetes: inspect a failing workload before retrying a deployment\nkubectl describe pod <pod-name> -n streaming-app-prod\nkubectl logs <pod-name> -n streaming-app-prod --previous",
    },
    {
      heading: "Recovery: prove that the rollback path works",
      paragraphs: [
        "A production-oriented release process needs a rollback path before a release fails. Helm release history provides a controlled way to return workloads to a previous revision. However, a rollback command is only the beginning: the team must verify the images, rollout status, ingress response and critical user journeys after the change.",
        "The capstone documented release rollback and restoration checks. It also clearly distinguishes completed verification from future work, including isolated database recovery validation. That precision matters. Reliability claims should be supported by tested recovery evidence, not by architecture diagrams alone.",
      ],
      code: "helm history streamingapp -n streaming-app-prod\nhelm rollback streamingapp <revision> -n streaming-app-prod\n\nkubectl rollout status deployment/frontend \\\n  -n streaming-app-prod\n\n# Then verify login, playback, chat and the deployed image digests.",
    },
    {
      heading: "Lessons I am carrying forward",
      bullets: [
        "DevOps is a connected system of practices, not a checklist of tools.",
        "Start from application behavior, then add cloud components one controlled layer at a time.",
        "Separate durable data and state from replaceable environments.",
        "Promote immutable artifacts instead of rebuilding for every environment.",
        "Treat observability, rollback and teardown as first-class delivery features.",
        "Be exact about what has been tested and what remains to be verified.",
      ],
    },
    {
      heading: "Closing perspective",
      paragraphs: [
        "This capstone moved my perspective beyond deploying an application. The engineering challenge was creating a platform where a source-code change could become a traceable, monitored and recoverable cloud release. Terraform, Ansible, Jenkins, Docker, EKS, Helm, Prometheus, Grafana and CloudWatch each serve a different purpose; the platform becomes valuable when those responsibilities are connected deliberately.",
        "That is the kind of work I want to keep building: systems that are not only deployable, but dependable.",
      ],
    },
  ],
};
