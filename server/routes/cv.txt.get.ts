import { defineEventHandler } from 'nitro/h3';
import { useRuntimeConfig } from 'nitro/runtime-config';

import { getPublicCv } from '#server/utils/cv';
import { resumePlainText } from '#shared/agents/plaintext';

export default defineEventHandler(event => {
  event.res.headers.set('content-type', 'text/plain; charset=utf-8');
  return resumePlainText(getPublicCv(), useRuntimeConfig().public.siteUrl);
});
