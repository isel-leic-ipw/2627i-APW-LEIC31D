# Elasticsearch

Build the image and start the Elasticsearch container with Docker Compose:

```sh
docker compose up -d
```

Elasticsearch is available at <http://localhost:9200>. Verify that it is
running:

```sh
curl http://localhost:9200
```

Stop the container:

```sh
docker compose down
```

This image disables Elasticsearch security for local development only.  
Do not expose it to untrusted networks.
