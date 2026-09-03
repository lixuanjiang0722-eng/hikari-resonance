use chrono_tz::Tz;
use serde::{Deserialize, Serialize};
use std::{collections::HashSet, error::Error, fmt};

const EMBEDDED_CANON: &str = include_str!("../../canon/world.json");

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CanonDocument {
    pub canon_version: String,
    pub world: CanonWorld,
    pub entities: Vec<CanonEntity>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CanonWorld {
    pub world_id: String,
    pub display_name: String,
    pub clock: CanonClockConfiguration,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CanonClockConfiguration {
    pub timezone: String,
    pub utc_offset_minutes: i32,
    pub rate: f64,
    pub paused: bool,
    pub debug_time_shift_seconds: i64,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CanonEntity {
    pub id: String,
    pub entity_type: String,
    pub display_name: String,
    #[serde(default)]
    pub parent_id: Option<String>,
    #[serde(default)]
    pub reference_ids: Vec<String>,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub enum CanonError {
    Parse(String),
    InvalidField {
        field: String,
        reason: String,
    },
    DuplicateId(String),
    InvalidReference {
        source_id: String,
        target_id: String,
    },
}

impl fmt::Display for CanonError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Parse(message) => write!(formatter, "Canon JSON 格式无效：{message}"),
            Self::InvalidField { field, reason } => {
                write!(formatter, "Canon 字段 {field} 无效：{reason}")
            }
            Self::DuplicateId(id) => write!(formatter, "Canon 包含重复的稳定 ID：{id}"),
            Self::InvalidReference {
                source_id,
                target_id,
            } => write!(
                formatter,
                "Canon 实体 {source_id} 引用了不存在的 ID：{target_id}"
            ),
        }
    }
}

impl Error for CanonError {}

pub struct CanonLoader;

impl CanonLoader {
    pub fn load_embedded() -> Result<CanonDocument, CanonError> {
        Self::load_str(EMBEDDED_CANON)
    }

    pub fn load_str(source: &str) -> Result<CanonDocument, CanonError> {
        let canon: CanonDocument =
            serde_json::from_str(source).map_err(|error| CanonError::Parse(error.to_string()))?;
        Self::validate(&canon)?;
        Ok(canon)
    }

    fn validate(canon: &CanonDocument) -> Result<(), CanonError> {
        validate_required("canonVersion", &canon.canon_version)?;
        validate_stable_id("world.worldId", &canon.world.world_id)?;
        validate_required("world.displayName", &canon.world.display_name)?;
        validate_required("world.clock.timezone", &canon.world.clock.timezone)?;

        canon
            .world
            .clock
            .timezone
            .parse::<Tz>()
            .map_err(|_| CanonError::InvalidField {
                field: "world.clock.timezone".to_owned(),
                reason: format!("{} 不是受支持的 IANA 时区", canon.world.clock.timezone),
            })?;

        if !(-840..=840).contains(&canon.world.clock.utc_offset_minutes) {
            return Err(CanonError::InvalidField {
                field: "world.clock.utcOffsetMinutes".to_owned(),
                reason: "必须位于 -840 到 840 分钟之间".to_owned(),
            });
        }
        if !canon.world.clock.rate.is_finite() || canon.world.clock.rate <= 0.0 {
            return Err(CanonError::InvalidField {
                field: "world.clock.rate".to_owned(),
                reason: "必须是大于 0 的有限数值".to_owned(),
            });
        }

        let mut ids = HashSet::new();
        ids.insert(canon.world.world_id.as_str());
        for entity in &canon.entities {
            validate_stable_id("entities[].id", &entity.id)?;
            validate_required("entities[].entityType", &entity.entity_type)?;
            validate_required("entities[].displayName", &entity.display_name)?;
            if !ids.insert(entity.id.as_str()) {
                return Err(CanonError::DuplicateId(entity.id.clone()));
            }
        }

        for entity in &canon.entities {
            let references = entity.parent_id.iter().chain(entity.reference_ids.iter());
            for target_id in references {
                if target_id == &entity.id || !ids.contains(target_id.as_str()) {
                    return Err(CanonError::InvalidReference {
                        source_id: entity.id.clone(),
                        target_id: target_id.clone(),
                    });
                }
            }
        }

        Ok(())
    }
}

fn validate_required(field: &str, value: &str) -> Result<(), CanonError> {
    if value.trim().is_empty() {
        return Err(CanonError::InvalidField {
            field: field.to_owned(),
            reason: "不能为空".to_owned(),
        });
    }
    Ok(())
}

fn validate_stable_id(field: &str, value: &str) -> Result<(), CanonError> {
    validate_required(field, value)?;
    let mut characters = value.chars();
    let starts_validly = characters
        .next()
        .is_some_and(|character| character.is_ascii_lowercase());
    let remaining_is_valid = characters.all(|character| {
        character.is_ascii_lowercase()
            || character.is_ascii_digit()
            || character == '_'
            || character == '-'
    });
    if !starts_validly || !remaining_is_valid {
        return Err(CanonError::InvalidField {
            field: field.to_owned(),
            reason: format!(
                "稳定 ID“{value}”只能使用小写字母、数字、下划线或连字符，且必须以字母开头"
            ),
        });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const VALID_CANON: &str = r#"{
      "canonVersion": "0.1.0",
      "world": {
        "worldId": "world_test_001",
        "displayName": "测试世界",
        "clock": {
          "timezone": "Asia/Shanghai",
          "utcOffsetMinutes": 480,
          "rate": 1.0,
          "paused": false,
          "debugTimeShiftSeconds": 0
        }
      },
      "entities": [
        {
          "id": "city_test_001",
          "entityType": "city",
          "displayName": "测试城市",
          "parentId": "world_test_001"
        }
      ]
    }"#;

    #[test]
    fn valid_canon_loads() {
        let canon = CanonLoader::load_str(VALID_CANON).expect("load valid canon");

        assert_eq!(canon.canon_version, "0.1.0");
        assert_eq!(canon.world.world_id, "world_test_001");
        assert_eq!(canon.entities.len(), 1);
    }

    #[test]
    fn malformed_canon_is_rejected() {
        let error = CanonLoader::load_str("{ definitely not valid json")
            .expect_err("reject malformed canon");

        assert!(matches!(error, CanonError::Parse(_)));
    }

    #[test]
    fn missing_required_field_is_rejected() {
        let source = VALID_CANON.replace(r#""displayName": "测试世界","#, "");
        let error = CanonLoader::load_str(&source).expect_err("reject missing field");

        assert!(matches!(error, CanonError::Parse(_)));
    }

    #[test]
    fn duplicate_stable_id_is_rejected() {
        let source = VALID_CANON.replace(
            r#""entities": ["#,
            r#""entities": [
              {
                "id": "city_test_001",
                "entityType": "city",
                "displayName": "重复城市",
                "parentId": "world_test_001"
              },"#,
        );
        let error = CanonLoader::load_str(&source).expect_err("reject duplicate id");

        assert_eq!(error, CanonError::DuplicateId("city_test_001".to_owned()));
    }

    #[test]
    fn invalid_reference_is_rejected() {
        let source = VALID_CANON.replace("world_test_001", "missing_world_001");
        let source = source.replacen("missing_world_001", "world_test_001", 1);
        let error = CanonLoader::load_str(&source).expect_err("reject invalid reference");

        assert_eq!(
            error,
            CanonError::InvalidReference {
                source_id: "city_test_001".to_owned(),
                target_id: "missing_world_001".to_owned(),
            }
        );
    }

    #[test]
    fn embedded_minimal_canon_loads() {
        let canon = CanonLoader::load_embedded().expect("load embedded canon");

        assert_eq!(canon.world.world_id, "world_saint_garden_001");
        assert_eq!(canon.entities.len(), 3);
    }
}
