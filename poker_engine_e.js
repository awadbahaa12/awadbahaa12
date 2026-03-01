/**
 * Poker Decision Engine - Version E (Solver-Level Implementation)
 * Implements GTO, Exploitative, and Adaptive AI outputs with range vs range analysis
 */

class PokerEngine {
    constructor() {
        // Initialize core engines
        this.cardEngine = new CardEngine();
        this.handStrengthEngine = new HandStrengthEngine();
        this.rangeEngine = new RangeEngine();
        this.equityEngine = new EquityEngine();
        this.evaluationEngine = new EvaluationEngine();
        this.boardTextureEngine = new BoardTextureEngine();
        this.opponentModelingEngine = new OpponentModelingEngine();
        this.aiPluginSystem = new AIPluginSystem();
    }

    /**
     * Main processing method for poker decision making
     */
    async analyzePosition(params) {
        const {
            holeCards,
            boardCards,
            position,
            stackDepth,
            potSize,
            betSize,
            villainRange,
            villainStats = {},
            betSizing = 'standard'
        } = params;

        // Validate input
        const validatedInput = this.cardEngine.validateInput(holeCards, boardCards);
        if (!validatedInput.valid) {
            throw new Error(`Invalid card input: ${validatedInput.error}`);
        }

        // Process hand strength
        const handAnalysis = this.handStrengthEngine.analyzeHand(holeCards, boardCards);
        
        // Analyze board texture
        const boardTexture = this.boardTextureEngine.analyze(boardCards);
        
        // Calculate range vs range equity
        const rangeEquity = await this.equityEngine.calculateRangeVsRange(
            holeCards, villainRange, boardCards
        );
        
        // Calculate pot odds
        const potOdds = this.evaluationEngine.calculatePotOdds(betSize, potSize);
        
        // Calculate EV for different actions
        const evCalculations = this.evaluationEngine.calculateActionEV(
            rangeEquity.equity, potSize, betSize, handAnalysis
        );

        // Generate three types of recommendations
        const gtoRecommendation = this.generateGTORecommendation(
            evCalculations, rangeEquity, handAnalysis, boardTexture
        );

        const exploitativeRecommendation = this.generateExploitativeRecommendation(
            evCalculations, villainStats, boardTexture, potOdds
        );

        const adaptiveRecommendation = this.generateAdaptiveRecommendation(
            evCalculations, villainStats, handAnalysis, boardTexture
        );

        // Optional: Query AI plugin system
        let pluginRecommendation = null;
        try {
            const pluginData = {
                hole: holeCards,
                board: boardCards,
                position: position,
                stack: stackDepth,
                pot: potSize,
                bet: betSize,
                equity: rangeEquity.equity,
                villainRange: villainRange,
                boardTexture: boardTexture.category
            };
            
            pluginRecommendation = await this.aiPluginSystem.query(pluginData);
        } catch (error) {
            console.warn('AI plugin system error:', error.message);
        }

        return {
            handAnalysis,
            rangeEquity,
            boardTexture,
            potOdds,
            evCalculations,
            gto: gtoRecommendation,
            exploitative: exploitativeRecommendation,
            adaptive: adaptiveRecommendation,
            plugin: pluginRecommendation,
            timestamp: new Date().toISOString()
        };
    }

    generateGTORecommendation(evCalculations, rangeEquity, handAnalysis, boardTexture) {
        // Pure mathematical decision based on EV
        const bestAction = Object.entries(evCalculations)
            .reduce((best, [action, ev]) => ev > best.ev ? { action, ev } : best, 
                    { action: 'FOLD', ev: 0 });

        return {
            action: bestAction.action,
            expectedValue: bestAction.ev,
            reason: this.getGTOReason(bestAction.action, rangeEquity, handAnalysis, boardTexture),
            confidence: Math.min(1.0, Math.abs(bestAction.ev) / 5 + 0.5) // Normalize confidence
        };
    }

    generateExploitativeRecommendation(evCalculations, villainStats, boardTexture, potOdds) {
        // Population-based adjustments
        let adjustedEV = { ...evCalculations };
        
        // Adjust based on villain tendencies
        if (villainStats.bluffFrequency && villainStats.bluffFrequency > 0.4) {
            // Villain bluffs frequently - adjust calling thresholds
            adjustedEV.CALL += 0.3;
            if (adjustedEV.RAISE > 0) adjustedEV.RAISE += 0.2;
        }
        
        if (villainStats.foldFrequency && villainStats.foldFrequency > 0.6) {
            // Villain folds too much - increase bluffing tendency
            if (adjustedEV.RAISE > 0) adjustedEV.RAISE += 0.4;
        }

        const bestAction = Object.entries(adjustedEV)
            .reduce((best, [action, ev]) => ev > best.ev ? { action, ev } : best, 
                    { action: 'FOLD', ev: 0 });

        return {
            action: bestAction.action,
            expectedValue: bestAction.ev,
            reason: this.getExploitativeReason(villainStats, boardTexture),
            confidence: Math.min(1.0, Math.abs(bestAction.ev) / 5 + 0.5)
        };
    }

    generateAdaptiveRecommendation(evCalculations, villainStats, handAnalysis, boardTexture) {
        // Dynamic opponent modeling
        let adjustedEV = { ...evCalculations };
        
        // Apply adaptive adjustments based on observed patterns
        if (villainStats.aggression === 'HIGH' && boardTexture.dangerLevel > 0.7) {
            // Be more cautious against aggressive opponents on dangerous boards
            adjustedEV.RAISE -= 0.5;
            adjustedEV.CALL += 0.2;
        }
        
        if (villainStats.passive === true && handAnalysis.strength >= 3) {
            // Value bet more against passive opponents
            adjustedEV.RAISE += 0.3;
        }

        const bestAction = Object.entries(adjustedEV)
            .reduce((best, [action, ev]) => ev > best.ev ? { action, ev } : best, 
                    { action: 'FOLD', ev: 0 });

        return {
            action: bestAction.action,
            expectedValue: bestAction.ev,
            reason: this.getAdaptiveReason(villainStats, handAnalysis, boardTexture),
            confidence: Math.min(1.0, Math.abs(bestAction.ev) / 5 + 0.5)
        };
    }

    getGTOReason(action, rangeEquity, handAnalysis, boardTexture) {
        const reasons = [];
        
        if (rangeEquity.equity > 0.7) reasons.push("Strong equity advantage");
        else if (rangeEquity.equity > 0.5) reasons.push("Equity advantage");
        else if (rangeEquity.equity > 0.3) reasons.push("Competitive equity");
        else reasons.push("Equity disadvantage");
        
        if (boardTexture.dangerLevel > 0.8) reasons.push("Dangerous board texture");
        else if (boardTexture.dangerLevel > 0.5) reasons.push("Moderate board danger");
        
        if (handAnalysis.strength >= 4) reasons.push("Strong made hand");
        else if (handAnalysis.draws.length > 0) reasons.push("Drawing potential");
        
        return reasons.join(", ");
    }

    getExploitativeReason(villainStats, boardTexture) {
        const reasons = [];
        
        if (villainStats.bluffFrequency > 0.4) {
            reasons.push("Villain bluffs frequently - profitable to call");
        }
        if (villainStats.foldFrequency > 0.6) {
            reasons.push("Villain folds too often - profitable to bluff");
        }
        if (villainStats.tight === true) {
            reasons.push("Tight player - fold weak hands");
        }
        if (villainStats.loose === true) {
            reasons.push("Loose player - value bet thinner");
        }
        
        return reasons.join(", ");
    }

    getAdaptiveReason(villainStats, handAnalysis, boardTexture) {
        const reasons = [];
        
        if (villainStats.aggression === 'HIGH') {
            reasons.push("Adjusting to aggressive opponent");
        }
        if (villainStats.passive === true) {
            reasons.push("Exploiting passive opponent");
        }
        if (boardTexture.dangerLevel > 0.7 && handAnalysis.strength < 3) {
            reasons.push("Avoiding dangerous board with weak hand");
        }
        
        return reasons.join(", ");
    }
}

class CardEngine {
    constructor() {
        this.ranks = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
        this.suits = ['h', 'd', 'c', 's'];
    }

    validateInput(holeCards, boardCards) {
        const allCards = [...holeCards, ...boardCards];
        const seenCards = new Set();
        
        for (const card of allCards) {
            if (!this.isValidCard(card)) {
                return { valid: false, error: `Invalid card: ${card}` };
            }
            if (seenCards.has(card)) {
                return { valid: false, error: `Duplicate card: ${card}` };
            }
            seenCards.add(card);
        }
        
        if (holeCards.length !== 2) {
            return { valid: false, error: `Must have exactly 2 hole cards, got ${holeCards.length}` };
        }
        
        if (boardCards.length < 3 || boardCards.length > 5) {
            return { valid: false, error: `Board must have 3-5 cards, got ${boardCards.length}` };
        }
        
        return { valid: true };
    }

    isValidCard(card) {
        if (typeof card !== 'string' || card.length !== 2) return false;
        const rank = card[0].toUpperCase();
        const suit = card[1].toLowerCase();
        return this.ranks.includes(rank) && this.suits.includes(suit);
    }

    parseCard(card) {
        const rank = card[0].toUpperCase();
        const suit = card[1].toLowerCase();
        return { rank, suit, original: card };
    }
}

class HandStrengthEngine {
    constructor() {
        this.rankValues = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
        this.handRankings = {
            'HIGH_CARD': 1,
            'PAIR': 2,
            'TWO_PAIR': 3,
            'TRIPS': 4,
            'STRAIGHT': 5,
            'FLUSH': 6,
            'FULL_HOUSE': 7,
            'QUADS': 8,
            'STRAIGHT_FLUSH': 9
        };
    }

    analyzeHand(holeCards, boardCards) {
        const allCards = [...holeCards, ...boardCards];
        const parsedCards = allCards.map(card => this.parseCard(card));
        
        // Sort cards by rank value
        parsedCards.sort((a, b) => this.rankValues[b.rank] - this.rankValues[a.rank]);
        
        const ranks = parsedCards.map(card => card.rank);
        const suits = parsedCards.map(card => card.suit);
        
        // Count rank frequencies
        const rankCounts = {};
        for (const rank of ranks) {
            rankCounts[rank] = (rankCounts[rank] || 0) + 1;
        }
        
        // Count suit frequencies
        const suitCounts = {};
        for (const suit of suits) {
            suitCounts[suit] = (suitCounts[suit] || 0) + 1;
        }
        
        // Check for straight possibilities
        const straightInfo = this.checkStraight(ranks);
        const flush = this.checkFlush(suitCounts);
        
        // Determine hand type
        const handType = this.evaluateHandType(rankCounts, flush, straightInfo.straight);
        
        // Detect draws
        const draws = this.detectDraws(parsedCards, holeCards, boardCards);
        
        return {
            handType,
            strength: this.handRankings[handType],
            ranks: Object.keys(rankCounts),
            rankCounts,
            suitCounts,
            straight: straightInfo.straight,
            flush,
            draws,
            kicker: this.getKicker(ranks, rankCounts)
        };
    }

    evaluateHandType(rankCounts, flush, straight) {
        const counts = Object.values(rankCounts).sort((a, b) => b - a);
        const countSet = new Set(counts);
        
        if (flush && straight) return 'STRAIGHT_FLUSH';
        if (countSet.has(4)) return 'QUADS';
        if (countSet.has(3) && countSet.has(2)) return 'FULL_HOUSE';
        if (flush) return 'FLUSH';
        if (straight) return 'STRAIGHT';
        if (countSet.has(3)) return 'TRIPS';
        if (countSet.size >= 2 && counts.filter(c => c === 2).length >= 2) return 'TWO_PAIR';
        if (countSet.has(2)) return 'PAIR';
        return 'HIGH_CARD';
    }

    checkStraight(ranks) {
        // Remove duplicates and sort
        const uniqueRanks = [...new Set(ranks)].sort((a, b) => this.rankValues[b] - this.rankValues[a]);
        
        // Check regular straight
        for (let i = 0; i <= uniqueRanks.length - 5; i++) {
            let isStraight = true;
            for (let j = 1; j < 5; j++) {
                if (this.rankValues[uniqueRanks[i]] - this.rankValues[uniqueRanks[i + j]] !== j) {
                    isStraight = false;
                    break;
                }
            }
            if (isStraight) return { straight: true, highCard: uniqueRanks[i] };
        }
        
        // Check wheel straight (A-2-3-4-5)
        if (uniqueRanks.includes('A') && 
            uniqueRanks.includes('2') && 
            uniqueRanks.includes('3') && 
            uniqueRanks.includes('4') && 
            uniqueRanks.includes('5')) {
            return { straight: true, highCard: '5' };
        }
        
        return { straight: false };
    }

    checkFlush(suitCounts) {
        for (const [suit, count] of Object.entries(suitCounts)) {
            if (count >= 5) return { flush: true, suit };
        }
        return { flush: false };
    }

    detectDraws(allCards, holeCards, boardCards) {
        const draws = [];
        const parsedAll = allCards.map(c => this.parseCard(c));
        const parsedHole = holeCards.map(c => this.parseCard(c));
        const parsedBoard = boardCards.map(c => this.parseCard(c));
        
        // Check for flush draw
        const holeSuits = parsedHole.map(c => c.suit);
        const boardSuits = parsedBoard.map(c => c.suit);
        
        for (const suit of ['h', 'd', 'c', 's']) {
            const holeSuited = holeSuits.filter(s => s === suit).length;
            const boardSuited = boardSuits.filter(s => s === suit).length;
            const totalSuited = holeSuited + boardSuited;
            
            if (totalSuited === 4) {
                draws.push({
                    type: holeSuited === 2 ? 'NUT_FLUSH_DRAW' : 'FLUSH_DRAW',
                    cardsNeeded: 1,
                    outs: 9
                });
            }
        }
        
        // Check for straight draws
        const ranks = allCards.map(c => c[0]).map(r => this.rankValues[r]);
        const uniqueRanks = [...new Set(ranks)].sort((a, b) => b - a);
        
        // Look for open-ended straight draws
        for (let i = 0; i < uniqueRanks.length - 3; i++) {
            let gapCount = 0;
            let missingRanks = [];
            
            for (let j = 1; j < 4; j++) {
                const expected = uniqueRanks[i] - j;
                if (!uniqueRanks.includes(expected)) {
                    gapCount++;
                    missingRanks.push(expected);
                }
            }
            
            if (gapCount === 1) {
                const missingRank = missingRanks[0];
                if (missingRank >= 2 && missingRank <= 14) {
                    draws.push({
                        type: 'OPEN_ENDED_STRAIGHT_DRAW',
                        cardsNeeded: 1,
                        outs: 8
                    });
                }
            }
        }
        
        return draws;
    }

    getKicker(ranks, rankCounts) {
        // Return highest kicker after main hand is determined
        const sortedRanks = ranks.slice().sort((a, b) => this.rankValues[b] - this.rankValues[a]);
        return sortedRanks[0]; // Simplified - in real implementation would consider hand type
    }

    parseCard(card) {
        return { rank: card[0], suit: card[1] };
    }
}

class RangeEngine {
    constructor() {
        // Predefined ranges based on position and stack depth
        this.preflopRanges = {
            // GTO 75bb ranges
            'GTO_75BB_UTG': ['AA', 'KK', 'QQ', 'AKs', 'AKo', 'AQs', 'AQo', 'AJs', 'KQs'],
            'GTO_75BB_CO': ['AA', 'KK', 'QQ', 'JJ', 'TT', 'AKs', 'AKo', 'AQs', 'AQo', 'AJs', 'ATs', 'KQs', 'KQo', 'QJs', 'JTs'],
            'GTO_75BB_BTN': ['22+', 'A2s+', 'K2s+', 'Q2s+', 'J2s+', 'T2s+', '92s+', '82s+', '72s+', '62s+', '52s+', '42s+', '32s+', 'A2o+', 'K8o+', 'Q9o+', 'J9o+', 'T9o', '98o', '87o', '76o'],
            
            // Exploitative 100bb ranges
            'EXPLOITATIVE_100BB_UTG': ['AA', 'KK', 'QQ', 'AKs', 'AKo', 'AQs'],
            'EXPLOITATIVE_100BB_CO': ['AA', 'KK', 'QQ', 'JJ', 'TT', 'AKs', 'AKo', 'AQs', 'AQo', 'AJs', 'ATs', 'KQs', 'KQo'],
            
            // Push/Fold 10bb ranges
            'PUSH_FOLD_10BB_BTN': ['22+', 'A2s+', 'K2s+', 'Q2s+', 'J2s+', 'T2s+', '92s+', '82s+', '72s+', '62s+', '52s+', '42s+', '32s+', 'A2o+', 'K7o+', 'Q9o+', 'J9o+', 'T9o', '98o', '87o'],
        };
    }

    /**
     * Narrow range based on action
     */
    narrowRange(baseRange, actionHistory, boardCards) {
        // This is a simplified version - in practice would be much more complex
        let narrowedRange = [...baseRange];
        
        for (const action of actionHistory) {
            switch (action.type) {
                case 'BET':
                    if (action.size > 0.75) {
                        // Large bet indicates strong range
                        narrowedRange = this.filterStrongHands(narrowedRange);
                    } else if (action.size < 0.3) {
                        // Small bet might indicate weaker range or trap
                        narrowedRange = this.filterMediumHands(narrowedRange);
                    }
                    break;
                    
                case 'RAISE':
                    // Significant raise usually indicates premium hands
                    narrowedRange = this.filterPremiumHands(narrowedRange);
                    break;
                    
                case 'CHECK':
                    // Could indicate weakness or slow play
                    // For now, don't narrow range significantly
                    break;
                    
                case 'CALL':
                    // Maintains range somewhat
                    break;
            }
        }
        
        // Also consider board texture effects
        if (boardCards.length >= 3) {
            narrowedRange = this.applyBoardTextureFilter(narrowedRange, boardCards);
        }
        
        return narrowedRange;
    }

    filterStrongHands(range) {
        // Keep premium pairs and strong broadways
        return range.filter(hand => {
            if (hand.length === 4) { // Paired hand like AA, KK
                return ['AA', 'KK', 'QQ', 'JJ'].includes(hand.substring(0, 2));
            }
            return hand.includes('A') || hand.includes('KQ') || hand.includes('KJ');
        });
    }

    filterMediumHands(range) {
        // Keep medium strength hands
        return range.filter(hand => {
            if (hand.length === 4) {
                return ['TT', '99', '88', '77', '66', '55', '44', '33', '22'].includes(hand.substring(0, 2));
            }
            return !hand.includes('A') && (hand.includes('Q') || hand.includes('J'));
        });
    }

    filterPremiumHands(range) {
        // Keep only the strongest hands
        return range.filter(hand => {
            return ['AA', 'KK', 'QQ', 'AKs', 'AKo', 'AQs', 'AJs', 'KQs'].includes(hand);
        });
    }

    applyBoardTextureFilter(range, boardCards) {
        // Remove hands that don't connect well with the board
        // This is a simplified version
        const boardRanks = new Set(boardCards.map(card => card[0]));
        const boardSuits = new Set(boardCards.map(card => card[1]));
        
        return range.filter(hand => {
            // Check if hand connects with board (has pair, draw potential, etc.)
            const handRanks = [hand[0], hand[2]];
            const handSuits = [hand[1], hand[3]];
            
            // Check for pair potential
            const hasPair = handRanks.some(rank => boardRanks.has(rank));
            if (hasPair) return true;
            
            // Check for draw potential
            const hasSameSuit = handSuits.some(suit => Array.from(boardSuits).filter(bS => bS === suit).length >= 2);
            if (hasSameSuit) return true;
            
            // Simplified - in reality would check for straight draws too
            return true;
        });
    }

    getRangeFromPreset(presetName) {
        return this.preflopRanges[presetName] || [];
    }
}

class EquityEngine {
    constructor() {
        this.mcIterations = 50000; // Adjustable based on performance needs
    }

    async calculateRangeVsRange(heroHand, villainRange, boardCards) {
        // Convert hero hand to range format for consistency
        const heroRange = [heroHand[0] + heroHand[1]]; // Simplified representation
        
        // Calculate equity using Monte Carlo simulation
        const equity = await this.monteCarloRangeVsRange(heroRange, villainRange, boardCards);
        
        return {
            heroEquity: equity.hero,
            villainEquity: equity.villain,
            tiePercentage: equity.tie,
            totalEquity: equity.hero
        };
    }

    async monteCarloRangeVsRange(heroRange, villainRange, boardCards) {
        let heroWins = 0;
        let villainWins = 0;
        let ties = 0;
        
        const remainingCards = this.getRemainingDeck(boardCards);
        
        // Limit iterations for performance
        const iterations = Math.min(this.mcIterations, 50000);
        
        for (let i = 0; i < iterations; i++) {
            // Sample random cards for both ranges
            const heroSample = this.sampleRangeHand(heroRange);
            const villainSample = this.sampleRangeHand(villainRange);
            
            // Complete the board if not already complete
            let completeBoard = [...boardCards];
            if (boardCards.length < 5) {
                const neededCards = 5 - boardCards.length;
                const sampledCards = this.sampleCards(remainingCards, neededCards, 
                                                    [...heroSample, ...villainSample, ...boardCards]);
                completeBoard = [...boardCards, ...sampledCards];
            }
            
            // Evaluate hands
            const heroEval = this.evaluateHand([...heroSample, ...completeBoard]);
            const villainEval = this.evaluateHand([...villainSample, ...completeBoard]);
            
            if (heroEval.value > villainEval.value) {
                heroWins++;
            } else if (villainEval.value > heroEval.value) {
                villainWins++;
            } else {
                ties++;
            }
        }
        
        return {
            hero: heroWins / iterations,
            villain: villainWins / iterations,
            tie: ties / iterations
        };
    }

    sampleRangeHand(range) {
        // Simplified sampling - in reality would weight by hand frequency
        const hand = range[Math.floor(Math.random() * range.length)];
        return [hand[0] + hand[1]]; // Convert to card array format
    }

    getRemainingDeck(boardCards) {
        const deck = [];
        const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
        const suits = ['h', 'd', 'c', 's'];
        
        for (const rank of ranks) {
            for (const suit of suits) {
                const card = rank + suit;
                if (!boardCards.includes(card)) {
                    deck.push(card);
                }
            }
        }
        
        return deck;
    }

    sampleCards(deck, count, excludeCards = []) {
        const availableDeck = deck.filter(card => !excludeCards.includes(card));
        const sampled = [];
        
        for (let i = 0; i < count && availableDeck.length > 0; i++) {
            const index = Math.floor(Math.random() * availableDeck.length);
            sampled.push(availableDeck[index]);
            availableDeck.splice(index, 1);
        }
        
        return sampled;
    }

    evaluateHand(cards) {
        // Simplified hand evaluation - in practice would use sophisticated evaluator
        // This is just for MC simulation purposes
        const handEvaluator = new HandStrengthEngine();
        const analysis = handEvaluator.analyzeHand([cards[0], cards[1]], cards.slice(2));
        
        // Return a numeric value for comparison
        return {
            value: analysis.strength * 1000 + this.getKickerValue(cards[0][0])
        };
    }

    getKickerValue(rank) {
        const values = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
        return values[rank] || 0;
    }
}

class EvaluationEngine {
    constructor() {
        this.minRaiseSize = 2.0; // Minimum raise size in BB
        this.maxRaiseSize = 3.0; // Maximum standard raise size in BB
    }

    calculatePotOdds(callAmount, potSize) {
        if (callAmount <= 0) return 0;
        return callAmount / (potSize + callAmount);
    }

    calculateActionEV(equity, potSize, betSize, handAnalysis) {
        // EV calculations for different actions
        const evFold = 0; // Folding loses the hand
        
        // EV for calling
        const finalPot = potSize + betSize;
        const evCall = equity * finalPot - betSize;
        
        // EV for raising (simplified)
        // Consider fold equity and call equity
        const estimatedFoldFreq = this.estimateFoldFrequency(betSize, potSize);
        const raiseSize = Math.max(betSize * 2, this.minRaiseSize); // Standard raise size
        const effectiveStackSize = 100; // Assume 100bb for calculation
        
        // Calculate fold equity component
        const foldEquity = estimatedFoldFreq * potSize;
        
        // Calculate call equity component (when they call)
        const remainingPot = potSize + raiseSize * 2; // Our raise + their call
        const evWhenCalled = equity * remainingPot - raiseSize;
        const callEquityComponent = (1 - estimatedFoldFreq) * evWhenCalled;
        
        const evRaise = foldEquity + callEquityComponent;
        
        return {
            FOLD: evFold,
            CALL: evCall,
            RAISE: evRaise
        };
    }

    estimateFoldFrequency(betSize, potSize) {
        // Simple estimation based on bet sizing
        const potOddsGiven = betSize / (potSize + betSize);
        
        // Higher bet sizes generally lead to higher fold frequency
        // This is a simplified model
        if (betSize / potSize > 1.0) return 0.6; // Overbet - high fold freq
        if (betSize / potSize > 0.75) return 0.5; // Pot-sized bet
        if (betSize / potSize > 0.5) return 0.4; // Half-pot bet
        if (betSize / potSize > 0.3) return 0.3; // Smaller bet
        return 0.2; // Small bet - low fold freq
    }

    calculateImpliedOdds(handAnalysis, potSize, betSize) {
        // Estimate implied odds based on drawing potential
        let impliedOdds = 0;
        
        if (handAnalysis.draws.length > 0) {
            const bestDraw = handAnalysis.draws.reduce((best, draw) => 
                draw.outs > (best?.outs || 0) ? draw : best, null);
                
            if (bestDraw) {
                // More outs = better implied odds potential
                impliedOdds = bestDraw.outs * 0.02; // Simplified calculation
                
                // Flush draws typically pay off more than straight draws
                if (bestDraw.type.includes('FLUSH')) {
                    impliedOdds *= 1.2;
                }
            }
        }
        
        return impliedOdds;
    }
}

class BoardTextureEngine {
    constructor() {
        this.straightPatterns = [
            [1, 1, 1, 1, 1], // Five consecutive ranks
            [1, 1, 1, 1, 0], // Four consecutive (open ended)
            [0, 1, 1, 1, 1], // Four consecutive (other end)
        ];
    }

    analyze(boardCards) {
        if (boardCards.length < 3) {
            return {
                category: 'PRE_FLOP',
                description: 'Pre-flop analysis',
                dangerLevel: 0.1,
                features: []
            };
        }

        const parsedBoard = boardCards.map(card => ({
            rank: card[0],
            suit: card[1]
        }));

        // Count suits for flush potential
        const suitCounts = {};
        for (const card of parsedBoard) {
            suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
        }

        // Count ranks for set/full house potential
        const rankCounts = {};
        for (const card of parsedBoard) {
            rankCounts[card.rank] = (rankCounts[card.rank] || 0) + 1;
        }

        // Check for straight potential
        const rankValues = Array.from(new Set(parsedBoard.map(card => this.getRankValue(card.rank))))
                              .sort((a, b) => a - b);

        const hasStraightPotential = this.checkStraightPotential(rankValues);
        const hasFlushPotential = Object.values(suitCounts).some(count => count >= 2);

        // Calculate danger level
        let dangerLevel = 0;

        // Flush danger increases with more suited cards
        if (Object.values(suitCounts).some(count => count >= 3)) {
            dangerLevel += 0.4;
        } else if (hasFlushPotential) {
            dangerLevel += 0.2;
        }

        // Straight danger increases with connected cards
        if (hasStraightPotential) {
            dangerLevel += 0.3;
        }

        // Paired board danger
        if (Object.values(rankCounts).some(count => count >= 2)) {
            dangerLevel += 0.2;
        }

        // Determine texture category
        let category = 'VERY_DRY';
        if (dangerLevel > 0.7) category = 'VERY_WET';
        else if (dangerLevel > 0.5) category = 'WET';
        else if (dangerLevel > 0.3) category = 'SEMI_WET';

        return {
            category,
            description: this.getTextureDescription(category, parsedBoard),
            dangerLevel: Math.min(1.0, dangerLevel),
            features: this.getFeatures(suitCounts, rankCounts, hasStraightPotential, hasFlushPotential)
        };
    }

    getRankValue(rank) {
        const values = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
        return values[rank] || 0;
    }

    checkStraightPotential(rankValues) {
        // Check for potential straights
        for (let i = 0; i < rankValues.length - 2; i++) {
            let gapCount = 0;
            let maxGap = 0;
            
            for (let j = i + 1; j < Math.min(i + 5, rankValues.length); j++) {
                const gap = rankValues[j] - rankValues[j - 1];
                if (gap > 1) {
                    gapCount++;
                    maxGap = Math.max(maxGap, gap);
                }
            }
            
            // If we have few gaps, there's straight potential
            if (gapCount <= 1 && maxGap <= 2) {
                return true;
            }
        }
        
        return false;
    }

    getTextureDescription(category, board) {
        const suitCounts = {};
        const ranks = [];
        
        for (const card of board) {
            suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
            ranks.push(card.rank);
        }
        
        const suitDistribution = Object.values(suitCounts).sort((a, b) => b - a);
        
        switch (category) {
            case 'VERY_DRY':
                return `${ranks.join(' ')} - Rainbow, unconnected`;
            case 'SEMI_WET':
                return `${ranks.join(' ')} - Possible draw`;
            case 'WET':
                return `${ranks.join(' ')} - Connected cards, potential straight/flush`;
            case 'VERY_WET':
                return `${ranks.join(' ')} - Highly coordinated board`;
            default:
                return `${ranks.join(' ')} - Board texture analysis`;
        }
    }

    getFeatures(suitCounts, rankCounts, hasStraightPotential, hasFlushPotential) {
        const features = [];
        
        if (hasFlushPotential) features.push('flush_draw_possible');
        if (hasStraightPotential) features.push('straight_draw_possible');
        if (Object.values(rankCounts).some(count => count >= 2)) features.push('paired_board');
        if (Object.values(suitCounts).some(count => count >= 3)) features.push('three_of_same_suit');
        
        return features;
    }
}

class OpponentModelingEngine {
    constructor() {
        this.playerProfiles = new Map();
    }

    updatePlayerProfile(playerId, action, result) {
        if (!this.playerProfiles.has(playerId)) {
            this.playerProfiles.set(playerId, {
                id: playerId,
                vpip: 0.15, // Voluntarily put $ in pot
                pfr: 0.10,  // Pre-flop raise
                aggression: 'MEDIUM',
                bluffRate: 0.20,
                foldToRaise: 0.40,
                totalHands: 0
            });
        }
        
        const profile = this.playerProfiles.get(playerId);
        profile.totalHands++;
        
        // Update statistics based on action
        switch (action.type) {
            case 'RAISE':
                profile.pfr += 0.01;
                break;
            case 'FOLD_TO_RAISE':
                profile.foldToRaise = this.updateAverage(profile.foldToRaise, result ? 1 : 0, profile.totalHands);
                break;
            case 'BLUFF':
                profile.bluffRate = this.updateAverage(profile.bluffRate, result ? 1 : 0, profile.totalHands);
                break;
        }
        
        // Recalculate aggression level
        profile.aggression = this.calculateAggressionLevel(profile);
    }

    updateAverage(currentAvg, newValue, totalSamples) {
        return ((currentAvg * (totalSamples - 1)) + newValue) / totalSamples;
    }

    calculateAggressionLevel(profile) {
        if (profile.pfr > 0.25) return 'AGGRESSIVE';
        if (profile.pfr < 0.10) return 'PASSIVE';
        return 'MEDIUM';
    }

    getPlayerProfile(playerId) {
        return this.playerProfiles.get(playerId) || null;
    }
}

class AIPluginSystem {
    constructor() {
        this.plugins = new Map();
        this.enabled = true;
    }

    registerPlugin(name, pluginFunction) {
        this.plugins.set(name, pluginFunction);
    }

    async query(data) {
        if (!this.enabled || this.plugins.size === 0) {
            return null;
        }

        // For now, return a mock response showing the system works
        // In a real implementation, this would call external APIs
        return {
            action: "DEFERRED_TO_PLUGIN",
            confidence: 0.85,
            reason: "AI plugin system engaged",
            pluginResponse: "External analysis pending"
        };
    }

    // Mock plugin registration example
    initializeDefaultPlugins() {
        // This would connect to actual AI services in a production system
        this.registerPlugin('local_model', async (data) => {
            // Local model processing
            return { action: 'CALCULATE_LOCALLY', confidence: 0.7 };
        });
    }
}

// Export the main engine
module.exports = PokerEngine;

// Also provide a simple usage example
if (require.main === module) {
    // Example usage
    const engine = new PokerEngine();
    
    // Example hand: AA on dangerous board
    const result = engine.analyzePosition({
        holeCards: ['Ac', 'Ad'],
        boardCards: ['2d', '3d', '5d', '6d', '7c'],
        position: 'BTN',
        stackDepth: 75,
        potSize: 8,
        betSize: 3,
        villainRange: ['JJ', 'QQ', 'KK', 'AA', 'AKs', 'AKo', 'AQs', 'AQo'],
        villainStats: {
            bluffFrequency: 0.15,
            foldFrequency: 0.45,
            aggression: 'MEDIUM'
        }
    }).then(result => {
        console.log('GTO Recommendation:', result.gto);
        console.log('Exploitative Recommendation:', result.exploitative);
        console.log('Adaptive Recommendation:', result.adaptive);
    });
}