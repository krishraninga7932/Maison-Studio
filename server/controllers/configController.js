const StoreConfig = require("../models/StoreConfig");

const getStoreConfig = async (req, res) => {
  try {
    let config = await StoreConfig.findOne();
    if (!config) {
      config = await StoreConfig.create({
        homeShowcaseMode: "ALL",
        homeShowcaseTitle: "Featured Garments",
      });
    }
    return res.status(200).json({ success: true, config });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateStoreConfig = async (req, res) => {
  try {
    const { homeShowcaseMode, homeShowcaseTitle } = req.body;
    let config = await StoreConfig.findOne();
    if (!config) {
      config = new StoreConfig();
    }

    if (homeShowcaseMode) config.homeShowcaseMode = homeShowcaseMode;
    if (homeShowcaseTitle !== undefined)
      config.homeShowcaseTitle = homeShowcaseTitle.trim() || "Featured Garments";

    await config.save();
    return res.status(200).json({
      success: true,
      message: "Storefront settings updated",
      config,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getStoreConfig, updateStoreConfig };