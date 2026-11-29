import pkg from "sequelize";
const { DataTypes } = pkg;
import {sequelize} from "../config/database.js";
export const fetched_songs = sequelize.define("fetchedSong", {
    id: {
        type: DataTypes.TEXT,
        primaryKey: true,
        validate: {
            allowNull: false
        }
    },
    tags: {
        type: DataTypes.ARRAY(DataTypes.STRING),
    }
});