// Generators where the reader decides the names. One entry per template id that has "generator": true.
import { factory, strategy, chain } from './builders/patterns.js';
import { state, command, pipeline } from './builders/behaviour.js';
import { linkedList } from './builders/structures.js';
import { stack, queue } from './builders/buffers.js';
import { connectors } from './builders/connectors.js';
import { apis } from './builders/apis.js';
import { architecture } from './builders/architecture.js';

export const builders = { factory, strategy, 'chain-of-responsibility': chain, state, command, pipeline, 'linked-list': linkedList, stack, queue, ...connectors, ...apis, ...architecture };

/** The values the form starts with. */
export const defaults = id => Object.fromEntries(builders[id].fields.map(([field, , value]) => [field, value]));
