import { num, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* BPE merge exercise: apply a list of merges to a word and count tokens (lesson 9.1).
   Level 1: single merge shown as tokens, count result.
   Level 2: apply 2 merges step by step.
   Level 3: apply 3 merges (more complex tracking). */

export default {
  id: 'llm-bpe-merge',
  skill: 'llm.tokenization.bpe',
  title: 'BPE merges: tokenize a word',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      // Level 1: one merge, show the before/after in token form, count tokens
      const words = ['hello', 'python', 'number', 'morning', 'flower'];
      const word = rng.pick(words);
      // Start with character tokens
      let tokens = word.split('');
      
      // Pick a common pair to merge
      let pairs = [];
      for (let i = 0; i < tokens.length - 1; i++) {
        pairs.push({ pair: tokens[i] + tokens[i + 1], pos: i });
      }
      if (pairs.length === 0) pairs = [{ pair: tokens[0], pos: 0 }];
      
      const { pair, pos } = rng.pick(pairs);
      const beforeTokens = tokens.length;
      
      // Merge the chosen pair
      tokens[pos] = pair;
      tokens.splice(pos + 1, 1);
      const afterTokens = tokens.length;
      
      const answer = afterTokens;
      const pairStr = `'${pair.substring(0, 1)}'+'${pair.substring(1)}'`;
      
      return {
        prompt: `Start with the word <span class="m">"${word}"</span> split into character tokens: ${m(`[${word.split('').map(c => `'${c}'`).join(', ')}]`)} (${beforeTokens} tokens).<br>Apply the merge ${m(pairStr)} → ${m(`'${pair}'`)}. How many tokens remain?`,
        answerType: 'number',
        answer,
        data: { word, pair, beforeTokens, afterTokens },
        hint: `The merge ${m(`'${pair[0]}'+'${pair[1]}'`)} → ${m(`'${pair}'`)} combines two adjacent tokens into one, reducing the count by 1.`,
        solution: steps(
          step(`Find ${m(`'${pair[0]}'`)} next to ${m(`'${pair[1]}'`)} in the token list`),
          step(`Replace the adjacent pair with ${m(`'${pair}'`)}, reducing the list from ${beforeTokens} to ${afterTokens} tokens`),
        ) + ans(num(afterTokens)),
      };
    } else if (level === 2) {
      // Level 2: apply 2 merges step by step
      const word = 'banana';
      let tokens = word.split('');  // ['b', 'a', 'n', 'a', 'n', 'a']
      
      // Merges: 'a' + 'n' → 'an', then 'an' + 'a' → 'ana'
      // After first: ['b', 'an', 'an', 'a']  (4 tokens)
      // After second: ['b', 'ana', 'n', 'a']  (4 tokens, different merges possible)
      // Let's define it clearly
      
      const merge1 = 'a' + 'n';  // 'an'
      const merge2 = 'an' + 'a'; // 'ana'
      
      // Start
      let step1Tokens = tokens.slice();
      // Apply merge1: find all 'a' next to 'n'
      for (let i = step1Tokens.length - 2; i >= 0; i--) {
        if (step1Tokens[i] === 'a' && step1Tokens[i + 1] === 'n') {
          step1Tokens[i] = 'an';
          step1Tokens.splice(i + 1, 1);
          break;  // only first occurrence
        }
      }
      
      // Apply merge2: find all 'an' next to 'a'
      let step2Tokens = step1Tokens.slice();
      for (let i = step2Tokens.length - 2; i >= 0; i--) {
        if (step2Tokens[i] === 'an' && step2Tokens[i + 1] === 'a') {
          step2Tokens[i] = 'ana';
          step2Tokens.splice(i + 1, 1);
          break;  // only first
        }
      }
      
      const answer = step2Tokens.length;
      
      return {
        prompt: `Start with <span class="m">"${word}"</span> split into characters: ${m(`['b','a','n','a','n','a']`)} (6 tokens).<br>Apply merge 1: ${m(`'a'+'n'→'an'`)}.<br>Then apply merge 2: ${m(`'an'+'a'→'ana'`)}.<br>How many tokens after both merges?`,
        answerType: 'number',
        answer,
        data: { word, merge1, merge2, step1: step1Tokens.join(','), step2: step2Tokens.join(',') },
        hint: `After the first merge ${m(`'a'+'n'→'an'`)}, count how many tokens you have. Then find the leftmost ${m(`'an'`)} next to ${m(`'a'`)} and merge it.`,
        solution: steps(
          step(`Start: ${m(`['b','a','n','a','n','a']`)}`),
          step(`Apply ${m(`'a'+'n'→'an'`)}: replace the first 'a' next to 'n' → ${m(`['b','an','an','a']`)} (4 tokens)`),
          step(`Apply ${m(`'an'+'a'→'ana'`)}: replace the leftmost 'an' next to 'a' → ${m(`['b','ana','n','a']`)} (4 tokens)`),
        ) + ans(num(answer)),
      };
    } else {
      // Level 3: 3 merges, more complex scenario
      const word = 'playing';  // 7 characters
      let tokens = word.split('');
      
      // Define 3 merges to apply in order
      const merges = [
        { a: 'a', b: 'y', name: 'ay' },
        { a: 'ay', b: 'i', name: 'ayi' },
        { a: 'p', b: 'l', name: 'pl' },
      ];
      
      let currentTokens = tokens.slice();
      const steps_applied = [];
      
      for (const { a, b, name } of merges) {
        // Apply this merge (first occurrence)
        let found = false;
        for (let i = 0; i < currentTokens.length - 1; i++) {
          if (currentTokens[i] === a && currentTokens[i + 1] === b) {
            steps_applied.push(currentTokens.join(','));
            currentTokens[i] = name;
            currentTokens.splice(i + 1, 1);
            found = true;
            break;
          }
        }
        if (!found) {
          // Merge not found; skip or note it
          steps_applied.push(`${a}+${b} not found`);
        }
      }
      
      const answer = currentTokens.length;
      
      return {
        prompt: `Start with <span class="m">"${word}"</span> as single characters: ${m(word.split('').join(','))} (${tokens.length} tokens).<br>Apply these merges in order:<br>1. ${m(`'a'+'y'→'ay'`)}<br>2. ${m(`'ay'+'i'→'ayi'`)}<br>3. ${m(`'p'+'l'→'pl'`)}<br>How many tokens after all three merges?`,
        answerType: 'number',
        answer,
        data: { word, merges, steps: steps_applied },
        hint: `Apply each merge to the leftmost occurrence of that pair. After each merge, the token list shrinks by one (two tokens become one).`,
        solution: steps(
          step(`Start: ${m(word.split('').join(','))}`),
          step(`Merge ${m(`'a'+'y'→'ay'`)}: ${m(`['p','l','ay','i','n','g']`)} (6 tokens)`),
          step(`Merge ${m(`'ay'+'i'→'ayi'`)}: ${m(`['p','l','ayi','n','g']`)} (5 tokens)`),
          step(`Merge ${m(`'p'+'l'→'pl'`)}: ${m(`['pl','ayi','n','g']`)} (4 tokens)`),
        ) + ans(num(answer)),
      };
    }
  },
  verify(p) {
    // Recompute independently and check if it matches p.answer
    let tokens = p.data.word.split('');
    if (p.data.merges) {
      // Level 3: apply each merge
      for (const { a, b, name } of p.data.merges) {
        for (let i = 0; i < tokens.length - 1; i++) {
          if (tokens[i] === a && tokens[i + 1] === b) {
            tokens[i] = name;
            tokens.splice(i + 1, 1);
            break;
          }
        }
      }
    } else if (p.data.merge1 && p.data.merge2) {
      // Level 2: apply 2 merges
      const [a1, b1] = [p.data.merge1[0], p.data.merge1[1]];
      const [a2, b2] = [p.data.merge2[0], p.data.merge2[1]];
      
      for (let i = 0; i < tokens.length - 1; i++) {
        if (tokens[i] === a1 && tokens[i + 1] === b1) {
          tokens[i] = p.data.merge1;
          tokens.splice(i + 1, 1);
          break;
        }
      }
      for (let i = 0; i < tokens.length - 1; i++) {
        if (tokens[i] === a2 && tokens[i + 1] === b2) {
          tokens[i] = p.data.merge2;
          tokens.splice(i + 1, 1);
          break;
        }
      }
    } else {
      // Level 1: single merge
      const [a, b] = [p.data.pair[0], p.data.pair[1]];
      for (let i = 0; i < tokens.length - 1; i++) {
        if (tokens[i] === a && tokens[i + 1] === b) {
          tokens[i] = p.data.pair;
          tokens.splice(i + 1, 1);
          break;
        }
      }
    }
    return tokens.length === p.answer;
  },
};
