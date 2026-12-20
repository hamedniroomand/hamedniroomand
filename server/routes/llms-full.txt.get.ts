import { defineEventHandler } from 'nitro/h3';
import { useRuntimeConfig } from 'nitro/runtime-config';

import { getPublicCv } from '#server/utils/cv';
import { llmsFullTxt } from '#shared/agents/llms';

export default defineEventHandler(event => {
  event.res.headers.set('content-type', 'text/plain; charset=utf-8');
  return llmsFullTxt(getPublicCv(), useRuntimeConfig().public.siteUrl);
});
