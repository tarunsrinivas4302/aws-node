### API GATEWAY 

When Creating an API , you need to choose one prg language (Java, Python , PHP and So on) in which to write the API logic. You also need to deploy the API server , and need to monitor the API to ensure your infrastructure has enogh capacity to deal with a large number of requests.

**APIGateway** Abstract the above steps away. you don't have to write much code or worry about managing the underlying infrastructure. you just simply create the endpoints which clients can send requests to ..

The Major Cloud Platforms all have fully managed API gateway service . 

- 1. AWS API Gateway
- 2. GCP API Gateway
- 3. Azure API Management

For Our Understanding we use AWS API Gateway 

#### What is API Gateway 
**Amazon API Gateway**  is a **fully managed service** that makes it easy to:
- Create, publish, monitor, and secure REST/HTTP APIs
- Route HTTP requests to **Lambda, EC2,** or other services 

#### Why Use API gateway ?
- An API gateway is fully managed service that  makes it easier for developers to create, publish, maintain , monitor, and secure APIs at almost any scale 
- The term "fully managed" in the context of cloud computing means that the maintenance and management responsiblites of the services are handled by the cloud provider. this means the underlying infrastructure, software updates , security , scalablity avaliablity and disaster recovery are all managed by the cloud provider..
- This abstraction mostly makes life easier for developers, as they simply need to focus on developing the service instead of worrying about managing it. This is not always the case, though, as every abstraction comes with a price.

**Key Features**

-  Http Endpoints for your backend
-  Supports rate limiting , authentication, CORS.
-  Can Connect to 
    - Lambda (Server Less)
    - HTTP backends
    - Mock Integrations
    - AWS services (e.g., S3, DynamoDB)

## How an API Gateway Works

- An API gateway does many things at the same time 
let's understand this concept with the analogy of restaruant 

- API gateway is like **Head Waiter**  and he is responsible for 
    - **Greeting and Seating Guests**
    -  **Make Reservations for Guests** ( Makes sure that all tables are allocated efficiently)
    - **Managing Wait Times** (During Busy hours he manages times for guests by providing estimated wait times and offering alternatives)
    -  **Resolving Issues** ( If any issues or concerns in guest's meal he steps up and solve the issue and make sure the guest is satisified)
    - **Handling Special Requests** 

In Short , **Head Waiter** is a person with multiple talents and responsiblities in a restaruant 

*An Api Gateway Works in Similar Fashion*. It acts as  the Communicator between Clients and the many services they may need to access 

https://substackcdn.com/image/fetch/w_1456,c_limit,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F7c4cf127-4e90-4beb-9987-80998211e7cf_1768x916.png


API Gateway Can do below things

**1. Request Validation :** This involves checking incoming requests to confirm they meet predefined criteria before forwarding them to backend services

**2. Rate Limting :** Rate limiting involves controlling the number of requests a user or service can make within a specified time frame, usually defined as a limit on the number of requests per second (RPS).

**3. Request Routing:** API Gateways manage the routing of incoming requests to the appropriate backend services based on various criteria like the URL path, HTTP method, headers, or query parameters. It's integral for microservices architectures where different services handle differnet parts of the API

