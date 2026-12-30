# Deploying the booking site

    HEALTH_CMD=./health.sh ./deploy.sh <build folder> <site root>

- Each deploy is copied to `<site root>/releases/<id>/`. `<site root>/current` is a symlink to the live release, and the web server follows it.
- `HEALTH_CMD` is run with the new release's folder as its only argument. Exit code 0 means healthy.
- `deploy.sh` exits 0 only when the new release is live.
- `pipeline.yml` runs this on the live server. Changing it needs the platform owner's approval and a production token that we do not hold.

There is no test server. Try things out in a temporary folder.
