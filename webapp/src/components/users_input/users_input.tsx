// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import debounce from 'lodash/debounce';
import React, {useEffect} from 'react';
import type {MultiValue, StylesConfig} from 'react-select';
import AsyncSelect from 'react-select/async';

import type {UserProfile} from '@mattermost/types/users';

interface UsersInputProps {
    placeholder?: string;
    users: UserProfile[] | Array<{id: string}>;
    onChange?: (users: UserProfile[]) => void;
    actions: {
        searchProfiles: (term: string, options: Record<string, any>) => Promise<{data: UserProfile[]}>;
        getMissingProfilesByIds: (userIds: string[]) => Promise<{data: UserProfile[]}>;
    };
}

// UsersInput searches and selects user profiles displayed by username.
// Users prop can handle the user profile object or strings directly if the user object is not available.
// Returns the selected users ids in the `OnChange` value parameter.
export default function UsersInput(props: UsersInputProps) {
    // Extract the user IDs from the props.users array
    const userIds = React.useMemo(() => {
        if (!props.users || !props.users.length) {
            return [];
        }

        return props.users.map((user: UserProfile | {id: string}) => {
            return user.id;
        }).filter(Boolean);
    }, [props.users]);

    // Fetch missing profiles whenever userIds changes
    useEffect(() => {
        if (userIds.length > 0) {
            props.actions.getMissingProfilesByIds(userIds);
        }
    }, [userIds, props.actions]);

    const onChange = (newValue: MultiValue<string | UserProfile | {id: string}>) => {
        if (props.onChange) {
            props.onChange(newValue as unknown as UserProfile[]);
        }
    };

    const getOptionValue = (user: UserProfile | {id: string} | string) => {
        if (typeof user === 'object' && user.id) {
            return user.id;
        }
        return user as string;
    };

    const formatOptionLabel = (option: UserProfile | {id: string} | string) => {
        if (typeof option === 'object') {
            if ('username' in option && option.username) {
                const firstName = 'first_name' in option ? option.first_name : '';
                const lastName = 'last_name' in option ? option.last_name : '';

                if (firstName && lastName) {
                    return (
                        <React.Fragment key={option.id}>
                            {`@${option.username} (${firstName} ${lastName})`}
                        </React.Fragment>
                    );
                }

                return (
                    <React.Fragment key={option.id}>
                        {`@${option.username}`}
                    </React.Fragment>
                );
            }

            if (option.id) {
                return option.id;
            }
        }

        return option as string;
    };

    const debouncedSearchProfiles = debounce((term: string, callback: (data: UserProfile[]) => void) => {
        props.actions.searchProfiles(term, {allow_inactive: true}).
            then(({data}) => {
                callback(data);
            }).
            catch(() => {
                // eslint-disable-next-line no-console
                console.error('Error searching user profiles in custom attribute settings dropdown.');
                callback([]);
            });
    }, 150);

    const usersLoader = (term: string, callback: (data: UserProfile[]) => void) => {
        try {
            debouncedSearchProfiles(term, callback);
        } catch (error) {
            // eslint-disable-next-line no-console
            console.error(error);
            callback([]);
        }
    };

    const keyDownHandler = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.stopPropagation();
        }
    };

    return (
        <AsyncSelect
            isMulti={true}
            cacheOptions={true}
            defaultOptions={false}
            loadOptions={usersLoader}
            onChange={onChange}
            getOptionValue={getOptionValue}
            formatOptionLabel={formatOptionLabel}
            defaultMenuIsOpen={false}
            openMenuOnClick={false}
            isClearable={false}
            placeholder={props.placeholder}
            value={props.users}
            components={{DropdownIndicator: () => null, IndicatorSeparator: () => null}}
            styles={customStyles}
            menuPortalTarget={document.body}
            menuPosition={'fixed'}
            onKeyDown={keyDownHandler}
        />
    );
}

const customStyles: StylesConfig<any, true> = {
    container: (baseStyles) => ({
        ...baseStyles,
    }),
    control: (baseStyles, state) => ({
        ...baseStyles,
        minHeight: '46px',
        backgroundColor: 'var(--center-channel-bg, #fff)',
        borderColor: state.isFocused ? 'var(--button-bg, #1c58d9)' : 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.24)',
        boxShadow: state.isFocused ? '0 0 0 1px var(--button-bg, #1c58d9)' : 'none',
        '&:hover': {
            borderColor: state.isFocused ? 'var(--button-bg, #1c58d9)' : 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.48)',
        },
    }),
    menu: (baseStyles) => ({
        ...baseStyles,
        backgroundColor: 'var(--center-channel-bg, #fff)',
        border: '1px solid rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.16)',
    }),
    menuPortal: (baseStyles) => ({
        ...baseStyles,
        zIndex: 9999,
    }),
    option: (baseStyles, state) => {
        let backgroundColor = 'transparent';
        if (state.isSelected) {
            backgroundColor = 'var(--button-bg, #1c58d9)';
        } else if (state.isFocused) {
            backgroundColor = 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.08)';
        }
        return {
            ...baseStyles,
            backgroundColor,
            color: state.isSelected ? 'var(--button-color, #fff)' : 'var(--center-channel-color, #3f4350)',
            '&:active': {
                backgroundColor: state.isSelected ? 'var(--button-bg, #1c58d9)' : 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.16)',
            },
        };
    },
    noOptionsMessage: (baseStyles) => ({
        ...baseStyles,
        color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.64)',
    }),
    loadingMessage: (baseStyles) => ({
        ...baseStyles,
        color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.64)',
    }),
    singleValue: (baseStyles) => ({
        ...baseStyles,
        color: 'var(--center-channel-color, #3f4350)',
    }),
    multiValue: (baseStyles) => ({
        ...baseStyles,
        borderRadius: '50px',
        backgroundColor: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.08)',
    }),
    multiValueLabel: (baseStyles) => ({
        ...baseStyles,
        color: 'var(--center-channel-color, #3f4350)',
    }),
    multiValueRemove: (baseStyles) => ({
        ...baseStyles,
        borderRadius: '50px',
        color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.56)',
        '&:hover': {
            backgroundColor: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.16)',
            color: 'var(--error-text, #d24b4e)',
        },
    }),
    input: (baseStyles) => ({
        ...baseStyles,
        color: 'var(--center-channel-color, #3f4350)',
    }),
    placeholder: (baseStyles) => ({
        ...baseStyles,
        color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.64)',
    }),
    indicatorSeparator: (baseStyles) => ({
        ...baseStyles,
        backgroundColor: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.24)',
    }),
    dropdownIndicator: (baseStyles) => ({
        ...baseStyles,
        color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.48)',
        '&:hover': {
            color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.72)',
        },
    }),
    clearIndicator: (baseStyles) => ({
        ...baseStyles,
        color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.48)',
        '&:hover': {
            color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.72)',
        },
    }),
    loadingIndicator: (baseStyles) => ({
        ...baseStyles,
        color: 'rgba(var(--center-channel-color-rgb, 63, 67, 80), 0.48)',
    }),
};
