use anchor_lang::prelude::*;

declare_id!("JCePdxEnrseLznC1S6JoebPrgNM2ENAhiBMruMDEJTa2");

#[program]
pub mod oracle_price_validator {

    use super::*;

    pub fn initialize_market_config(
        ctx: Context<InitializeMarketConfig>,
        max_confidence_percentage: u64,
        max_oracle_age: i64,
        max_trade_size: u64,
    ) -> Result<()> {

        let config = &mut ctx.accounts.market_config;

        config.admin = ctx.accounts.admin.key();
        config.max_confidence_percentage = max_confidence_percentage;
        config.max_oracle_age = max_oracle_age;
        config.max_trade_size = max_trade_size;

        Ok(())
    }

    pub fn update_market_config(
        ctx: Context<UpdateMarketConfig>,
        max_confidence_percentage: u64,
        max_oracle_age: i64,
        max_trade_size: u64,
    ) -> Result<()> {

        let config = &mut ctx.accounts.market_config;

        require!(
            ctx.accounts.admin.key() == config.admin,
            OracleError::Unauthorized
        );

        config.max_confidence_percentage = max_confidence_percentage;
        config.max_oracle_age = max_oracle_age;
        config.max_trade_size = max_trade_size;

        Ok(())
    }

    pub fn validate_oracle_price(
        ctx: Context<ValidateOraclePrice>,
        price: i64,
        confidence: u64,
        oracle_timestamp: i64,
        trade_size: u64,
    ) -> Result<()> {

        let config = &ctx.accounts.market_config;

        let current_time = Clock::get()?.unix_timestamp;

        require!(price > 0, OracleError::InvalidPrice);

        require!(
            confidence <= config.max_confidence_percentage,
            OracleError::ConfidenceTooHigh
        );

        require!(
            current_time - oracle_timestamp <= config.max_oracle_age,
            OracleError::OracleTooOld
        );

        require!(
            trade_size <= config.max_trade_size,
            OracleError::TradeSizeExceeded
        );

        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeMarketConfig<'info> {

    #[account(
        init,
        payer = admin,
        space = 8 + MarketConfig::LEN,
        seeds=[b"market-config"],
        bump
    )]
    pub market_config: Account<'info, MarketConfig>,

    #[account(mut)]
    pub admin: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateMarketConfig<'info> {

    #[account(
        mut,
        seeds=[b"market-config"],
        bump
    )]
    pub market_config: Account<'info, MarketConfig>,

    pub admin: Signer<'info>,
}

#[derive(Accounts)]
pub struct ValidateOraclePrice<'info> {

    #[account(
        seeds=[b"market-config"],
        bump
    )]
    pub market_config: Account<'info, MarketConfig>,
}

#[account]
pub struct MarketConfig {

    pub admin: Pubkey,

    pub max_confidence_percentage: u64,

    pub max_oracle_age: i64,

    pub max_trade_size: u64,
}

impl MarketConfig {

    pub const LEN: usize =
        32 + // admin
        8 +  // confidence
        8 +  // oracle age
        8;   // trade size
}

#[error_code]
pub enum OracleError {

    #[msg("Price must be greater than zero")]
    InvalidPrice,

    #[msg("Confidence exceeds configured limit")]
    ConfidenceTooHigh,

    #[msg("Oracle data is stale")]
    OracleTooOld,

    #[msg("Trade size exceeds maximum")]
    TradeSizeExceeded,

    #[msg("Only admin can update configuration")]
    Unauthorized,
}