---
title: Nuxt layers over four independent backends
order: 2
lens: build
gloss: 'One frontend over four independent backends, one layer per domain.'
---

Structured the Nuxt app with Nuxt layers so one frontend works with four independent backends, each with its own API and authentication, one of them acting as SSO. Every domain sits in its own layer, and some layers are extended from external repositories as remote layers.
