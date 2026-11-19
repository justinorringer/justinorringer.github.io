# justinorringer.com

Personal website built with Jekyll 4 and deployed to GitHub Pages via GitHub Actions.

## Content

- `_data/photography.yml`: photo sets. Each set is a Cloudinary folder holding `1.jpg`–`4.jpg`. Mark portrait shots under `portrait:`.
- `_data/projects.yml`: project cards (image, description, repo link, tags).
- `contact.md`: contact page; the form posts to Formspree.

## Local development

With Ruby installed:

```bash
bundle install
bundle exec jekyll serve      # http://localhost:4000
```

Without Ruby, use a container:

```bash
podman run --rm -it -v "$PWD":/srv:Z -w /srv -p 4000:4000 docker.io/library/ruby:3.3 \
  sh -c 'bundle install && bundle exec jekyll serve --host 0.0.0.0'
```

## Deployment

Pushing to `main` triggers `.github/workflows/jekyll.yml`, which builds with the committed `Gemfile.lock` and deploys to Pages.
