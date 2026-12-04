import { describe, expect, it } from 'vitest';
import { highlight } from './card2.js';

describe('highlight', () => {
  it('setzt Tokens in Spans und escaped den Rest', () => {
    expect(highlight("if (i <= 10) return 'a'; // x", ['c', 's', 'k', 'n'])).toBe(
      '<span class="k">if</span> (i &#60;= <span class="n">10</span>) <span class="k">return</span> <span class="s">&#39;a&#39;</span>; <span class="c">// x</span>',
    );
  });
});
